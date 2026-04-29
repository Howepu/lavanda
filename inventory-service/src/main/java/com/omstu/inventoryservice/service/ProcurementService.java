package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.CreateProcurementOrderRequest;
import com.omstu.inventoryservice.dto.ReceiveProcurementOrderRequest;
import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.dto.ProcurementOrderDto;
import com.omstu.inventoryservice.dto.ProcurementOrderItemDto;
import com.omstu.inventoryservice.dto.ProcurementRestockPlanDto;
import com.omstu.inventoryservice.dto.ProcurementRestockPlanItemDto;
import com.omstu.inventoryservice.dto.SupplierDto;
import com.omstu.inventoryservice.exception.ResourceNotFoundException;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.Product;
import com.omstu.inventoryservice.model.ProcurementOrder;
import com.omstu.inventoryservice.model.ProcurementOrderItem;
import com.omstu.inventoryservice.model.ProcurementOrderStatus;
import com.omstu.inventoryservice.model.RestockPriority;
import com.omstu.inventoryservice.model.Supplier;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.ProductRepository;
import com.omstu.inventoryservice.repository.ProcurementOrderRepository;
import com.omstu.inventoryservice.repository.SupplierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ProcurementService {

    private static final DateTimeFormatter ORDER_NUMBER_FORMAT = DateTimeFormatter.ofPattern("yyyyMMdd-HHmmss-SSS");

    private final SupplierRepository supplierRepository;
    private final ProcurementOrderRepository procurementOrderRepository;
    private final ProductRepository productRepository;
    private final FloristicProductRepository floristicProductRepository;
    private final ProductService productService;
    private final FreshnessCalendarService freshnessCalendarService;

    @Transactional(readOnly = true)
    public List<SupplierDto> getSuppliers() {
        return supplierRepository.findAll(Sort.by(Sort.Direction.ASC, "name"))
                .stream()
                .map(this::toSupplierDto)
                .toList();
    }

    @Transactional(readOnly = true)
    public SupplierDto getSupplierById(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        return toSupplierDto(supplier);
    }

    @Transactional
    public SupplierDto createSupplier(SupplierDto supplierDto) {
        validateSupplierName(supplierDto.getName(), null);

        Supplier supplier = new Supplier();
        applySupplierDto(supplier, supplierDto);
        Supplier saved = supplierRepository.save(supplier);
        return toSupplierDto(saved);
    }

    @Transactional
    public SupplierDto updateSupplier(Long id, SupplierDto supplierDto) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));

        validateSupplierName(supplierDto.getName(), id);
        applySupplierDto(supplier, supplierDto);
        Supplier saved = supplierRepository.save(supplier);
        return toSupplierDto(saved);
    }

    @Transactional
    public void deactivateSupplier(Long id) {
        Supplier supplier = supplierRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + id));
        supplier.setActive(false);
        supplierRepository.save(supplier);
    }

    @Transactional(readOnly = true)
    public ProcurementRestockPlanDto getRestockPlan() {
        List<ProcurementRestockPlanItemDto> items = buildRestockPlanItems();
        return buildRestockPlanDto(items);
    }

    @Transactional(readOnly = true)
    public List<ProcurementOrderDto> getOrders() {
        return procurementOrderRepository.findAllDetailed()
                .stream()
                .map(this::toOrderDto)
                .toList();
    }

    @Transactional
    public ProcurementOrderDto createFromRestockPlan(CreateProcurementOrderRequest request) {

        Supplier supplier = supplierRepository.findById(request.getSupplierId())
                .orElseThrow(() -> new ResourceNotFoundException("Supplier not found with id: " + request.getSupplierId()));

        if (!Boolean.TRUE.equals(supplier.getActive())) {
            throw new IllegalArgumentException("Supplier is inactive: " + supplier.getName());
        }

        List<ProcurementRestockPlanItemDto> allRestockItems = buildRestockPlanItems();
        if (allRestockItems.isEmpty()) {
            throw new IllegalArgumentException("No products require replenishment right now");
        }

        List<ProcurementRestockPlanItemDto> restockItems;
        if (request.getSelectedProductIds() != null && !request.getSelectedProductIds().isEmpty()) {
            restockItems = allRestockItems.stream()
                    .filter(item -> request.getSelectedProductIds().contains(item.getProductId()))
                    .toList();
            if (restockItems.isEmpty()) {
                throw new IllegalArgumentException("None of the selected products require replenishment");
            }
        } else {
            restockItems = allRestockItems;
        }

        LocalDate expectedDeliveryDate = request.getExpectedDeliveryDate() != null
                ? request.getExpectedDeliveryDate()
                : LocalDate.now().plusDays(5);

        ProcurementOrder order = new ProcurementOrder();
        order.setOrderNumber(generateOrderNumber());
        order.setSupplier(supplier);
        order.setStatus(ProcurementOrderStatus.PLACED);
        order.setOrderDate(LocalDate.now());
        order.setExpectedDeliveryDate(expectedDeliveryDate);
        order.setNotes(request.getNotes());

        List<ProcurementOrderItem> items = new ArrayList<>();
        BigDecimal totalAmount = BigDecimal.ZERO;

        int sequence = 1;
        for (ProcurementRestockPlanItemDto restockItem : restockItems) {
            Product product = productRepository.findById(restockItem.getProductId())
                    .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + restockItem.getProductId()));

            ProcurementOrderItem item = new ProcurementOrderItem();
            item.setOrder(order);
            item.setProductId(product.getId());
            item.setProductName(product.getName());
            item.setArticleNumber(product.getArticleNumber());
            item.setQuantityOrdered(restockItem.getSuggestedQuantity());
            item.setQuantityReceived(0);
            item.setUnitPrice(Optional.ofNullable(product.getPrice()).orElse(BigDecimal.ZERO));
            item.setBatchNumber(generateBatchNumber(order.getOrderNumber(), sequence++));
            item.setDeliveryDate(expectedDeliveryDate);

            if (product instanceof FloristicProduct floristicProduct) {
                int freshnessDays = Optional.ofNullable(floristicProduct.getFreshnessDays()).orElse(7);
                item.setExpiryDate(expectedDeliveryDate.plusDays(freshnessDays));
            }

            items.add(item);
            totalAmount = totalAmount.add(item.getUnitPrice().multiply(BigDecimal.valueOf(item.getQuantityOrdered())));
        }

        order.setItems(items);
        order.setTotalAmount(totalAmount.setScale(2, RoundingMode.HALF_UP));

        ProcurementOrder saved = procurementOrderRepository.save(order);
        return toOrderDto(saved);
    }

    @Transactional
    public ProcurementOrderDto cancelOrder(Long id) {
        ProcurementOrder order = procurementOrderRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Procurement order not found with id: " + id));

        if (order.getStatus() == ProcurementOrderStatus.RECEIVED) {
            throw new IllegalArgumentException("Received procurement order cannot be cancelled: " + order.getOrderNumber());
        }

        if (order.getStatus() == ProcurementOrderStatus.CANCELLED) {
            return toOrderDto(order);
        }

        order.setStatus(ProcurementOrderStatus.CANCELLED);
        ProcurementOrder saved = procurementOrderRepository.save(order);
        return toOrderDto(saved);
    }

    @Transactional
    public ProcurementOrderDto receiveOrder(Long id) {
        ProcurementOrder order = procurementOrderRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Procurement order not found with id: " + id));

        if (order.getStatus() == ProcurementOrderStatus.RECEIVED) {
            throw new IllegalArgumentException("Procurement order is already received: " + order.getOrderNumber());
        }
        if (order.getStatus() == ProcurementOrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Cancelled procurement order cannot be received: " + order.getOrderNumber());
        }

        LocalDate receivedAt = LocalDate.now();
        int sequence = 1;
        for (ProcurementOrderItem item : order.getItems()) {
            int receivedQuantity = Optional.ofNullable(item.getQuantityOrdered()).orElse(0);
            sequence = processReceivedItem(order, item, receivedQuantity, null, receivedAt, sequence);
        }

        order.setStatus(ProcurementOrderStatus.RECEIVED);
        order.setReceivedAt(receivedAt);
        return toOrderDto(procurementOrderRepository.save(order));
    }

    @Transactional
    public ProcurementOrderDto receiveOrderWithActualQuantities(Long id, ReceiveProcurementOrderRequest request) {
        ProcurementOrder order = procurementOrderRepository.findDetailedById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Procurement order not found with id: " + id));

        if (order.getStatus() == ProcurementOrderStatus.RECEIVED) {
            throw new IllegalArgumentException("Procurement order is already received: " + order.getOrderNumber());
        }
        if (order.getStatus() == ProcurementOrderStatus.CANCELLED) {
            throw new IllegalArgumentException("Cancelled procurement order cannot be received: " + order.getOrderNumber());
        }

        LocalDate receivedAt = LocalDate.now();
        int sequence = 1;

        for (ProcurementOrderItem item : order.getItems()) {
            ReceiveProcurementOrderRequest.ReceiveItemDto receiveDto = request.getItems().stream()
                    .filter(dto -> dto.getItemId().equals(item.getId()))
                    .findFirst()
                    .orElse(null);

            int receivedQuantity = receiveDto != null
                    ? Math.max(0, receiveDto.getQuantityReceived())
                    : Optional.ofNullable(item.getQuantityOrdered()).orElse(0);

            String customBatchNumber = receiveDto != null && receiveDto.getBatchNumber() != null
                    && !receiveDto.getBatchNumber().isBlank() ? receiveDto.getBatchNumber() : null;

            if (receiveDto != null && receiveDto.getNotes() != null) {
                item.setNotes(receiveDto.getNotes());
            }

            sequence = processReceivedItem(order, item, receivedQuantity, customBatchNumber, receivedAt, sequence);
        }

        if (request.getNotes() != null && !request.getNotes().isBlank()) {
            order.setNotes(order.getNotes() != null
                    ? order.getNotes() + "; " + request.getNotes()
                    : request.getNotes());
        }

        order.setStatus(ProcurementOrderStatus.RECEIVED);
        order.setReceivedAt(receivedAt);
        return toOrderDto(procurementOrderRepository.save(order));
    }

    private int processReceivedItem(ProcurementOrder order, ProcurementOrderItem item,
                                    int receivedQuantity, String customBatchNumber,
                                    LocalDate receivedAt, int sequence) {
        item.setQuantityReceived(receivedQuantity);

        if (receivedQuantity <= 0) {
            return sequence;
        }

        Product product = productRepository.findById(item.getProductId())
                .orElseThrow(() -> new ResourceNotFoundException("Product not found with id: " + item.getProductId()));

        if (product instanceof FloristicProduct floristicProduct) {
            FreshnessCalendarDto freshnessDto = new FreshnessCalendarDto();
            freshnessDto.setFlowerId(product.getId());
            String batchNum = customBatchNumber != null ? customBatchNumber
                    : (item.getBatchNumber() != null ? item.getBatchNumber()
                    : generateBatchNumber(order.getOrderNumber(), sequence++));
            freshnessDto.setBatchNumber(batchNum);
            freshnessDto.setQuantity(receivedQuantity);
            freshnessDto.setDeliveryDate(Optional.ofNullable(item.getDeliveryDate()).orElse(receivedAt));

            LocalDate expiryDate = item.getExpiryDate();
            if (expiryDate == null) {
                int freshnessDays = Optional.ofNullable(floristicProduct.getFreshnessDays()).orElse(7);
                expiryDate = freshnessDto.getDeliveryDate().plusDays(freshnessDays);
            }
            freshnessDto.setExpiryDate(expiryDate);
            freshnessDto.setNotes(buildReceivingNotes(order, item));
            freshnessCalendarService.create(freshnessDto);
        } else {
            int currentQuantity = Optional.ofNullable(product.getQuantity()).orElse(0);
            productService.updateProductQuantity(product.getId(), currentQuantity + receivedQuantity);
        }
        return sequence;
    }

    private List<ProcurementRestockPlanItemDto> buildRestockPlanItems() {
        List<ProcurementRestockPlanItemDto> items = new ArrayList<>();

        for (FloristicProduct product : floristicProductRepository.findLowStockProducts()) {
            BigDecimal minStock = Optional.ofNullable(product.getMinStock()).orElse(BigDecimal.ZERO);
            int minStockQuantity = minStock.setScale(0, RoundingMode.CEILING).intValue();
            int currentQuantity = Optional.ofNullable(product.getQuantity()).orElse(0);

            if (minStockQuantity <= 0 || currentQuantity >= minStockQuantity) {
                continue;
            }

            int shortage = Math.max(minStockQuantity - currentQuantity, 0);
            int safetyBuffer = Math.max(1, (int) Math.ceil(minStockQuantity * 0.2));
            int suggestedQuantity = shortage + safetyBuffer;

            RestockPriority priority = currentQuantity <= 0 || product.getStatus() == null || product.getStatus().name().equals("OUT_OF_STOCK")
                    ? RestockPriority.CRITICAL
                    : shortage >= Math.max(1, (int) Math.ceil(minStockQuantity * 0.5))
                        ? RestockPriority.HIGH
                        : RestockPriority.MEDIUM;

            BigDecimal unitPrice = Optional.ofNullable(product.getPrice()).orElse(BigDecimal.ZERO);
            BigDecimal estimatedCost = unitPrice.multiply(BigDecimal.valueOf(suggestedQuantity)).setScale(2, RoundingMode.HALF_UP);

            ProcurementRestockPlanItemDto item = new ProcurementRestockPlanItemDto();
            item.setProductId(product.getId());
            item.setProductName(product.getName());
            item.setArticleNumber(product.getArticleNumber());
            item.setCategoryName(product.getCategory() != null ? product.getCategory().getName() : null);
            item.setCurrentQuantity(currentQuantity);
            item.setMinStock(minStock);
            item.setSuggestedQuantity(suggestedQuantity);
            item.setSafetyBuffer(safetyBuffer);
            item.setEstimatedCost(estimatedCost);
            item.setPriority(priority);
            item.setFreshnessDays(product.getFreshnessDays());
            item.setProductType("FLORISTIC");
            items.add(item);
        }

        items.sort(Comparator
                .comparing((ProcurementRestockPlanItemDto item) -> priorityRank(item.getPriority()))
                .thenComparing(ProcurementRestockPlanItemDto::getEstimatedCost, Comparator.reverseOrder()));

        return items;
    }

    private ProcurementRestockPlanDto buildRestockPlanDto(List<ProcurementRestockPlanItemDto> items) {
        int totalSuggestedQuantity = items.stream()
                .mapToInt(item -> Optional.ofNullable(item.getSuggestedQuantity()).orElse(0))
                .sum();

        BigDecimal estimatedBudget = items.stream()
                .map(item -> Optional.ofNullable(item.getEstimatedCost()).orElse(BigDecimal.ZERO))
                .reduce(BigDecimal.ZERO, BigDecimal::add)
                .setScale(2, RoundingMode.HALF_UP);

        long criticalCount = items.stream()
                .filter(item -> item.getPriority() == RestockPriority.CRITICAL)
                .count();

        return new ProcurementRestockPlanDto(
                items,
                totalSuggestedQuantity,
                estimatedBudget,
                (int) criticalCount,
                items.size(),
                LocalDateTime.now()
        );
    }

    private ProcurementOrderDto toOrderDto(ProcurementOrder order) {
        ProcurementOrderDto dto = new ProcurementOrderDto();
        dto.setId(order.getId());
        dto.setOrderNumber(order.getOrderNumber());
        dto.setSupplierId(order.getSupplier() != null ? order.getSupplier().getId() : null);
        dto.setSupplierName(order.getSupplier() != null ? order.getSupplier().getName() : null);
        dto.setStatus(order.getStatus());
        dto.setOrderDate(order.getOrderDate());
        dto.setExpectedDeliveryDate(order.getExpectedDeliveryDate());
        dto.setReceivedAt(order.getReceivedAt());
        dto.setTotalAmount(order.getTotalAmount());
        dto.setNotes(order.getNotes());
        dto.setItems(order.getItems() != null ? order.getItems().stream().map(this::toOrderItemDto).toList() : List.of());
        dto.setCreatedAt(order.getCreatedAt());
        dto.setUpdatedAt(order.getUpdatedAt());
        return dto;
    }

    private ProcurementOrderItemDto toOrderItemDto(ProcurementOrderItem item) {
        ProcurementOrderItemDto dto = new ProcurementOrderItemDto();
        dto.setId(item.getId());
        dto.setProductId(item.getProductId());
        dto.setProductName(item.getProductName());
        dto.setArticleNumber(item.getArticleNumber());
        dto.setQuantityOrdered(item.getQuantityOrdered());
        dto.setQuantityReceived(item.getQuantityReceived());
        dto.setUnitPrice(item.getUnitPrice());
        BigDecimal lineTotal = Optional.ofNullable(item.getUnitPrice()).orElse(BigDecimal.ZERO)
                .multiply(BigDecimal.valueOf(Optional.ofNullable(item.getQuantityOrdered()).orElse(0)))
                .setScale(2, RoundingMode.HALF_UP);
        dto.setLineTotal(lineTotal);
        dto.setBatchNumber(item.getBatchNumber());
        dto.setDeliveryDate(item.getDeliveryDate());
        dto.setExpiryDate(item.getExpiryDate());
        dto.setNotes(item.getNotes());

        boolean floristic = false;
        if (item.getProductId() != null) {
            floristic = productRepository.findById(item.getProductId()).orElse(null) instanceof FloristicProduct;
        }
        dto.setProductType(floristic ? "FLORISTIC" : "REGULAR");
        return dto;
    }

    private SupplierDto toSupplierDto(Supplier supplier) {
        return new SupplierDto(
                supplier.getId(),
                supplier.getName(),
                supplier.getContactPerson(),
                supplier.getPhone(),
                supplier.getEmail(),
                supplier.getCity(),
                supplier.getRating(),
                supplier.getNotes(),
                supplier.getActive(),
                supplier.getCreatedAt(),
                supplier.getUpdatedAt()
        );
    }

    private void applySupplierDto(Supplier supplier, SupplierDto supplierDto) {
        supplier.setName(supplierDto.getName());
        supplier.setContactPerson(supplierDto.getContactPerson());
        supplier.setPhone(supplierDto.getPhone());
        supplier.setEmail(supplierDto.getEmail());
        supplier.setCity(supplierDto.getCity());
        supplier.setRating(Optional.ofNullable(supplierDto.getRating()).orElse(0));
        supplier.setNotes(supplierDto.getNotes());
        supplier.setActive(Optional.ofNullable(supplierDto.getActive()).orElse(true));
    }

    private void validateSupplierName(String name, Long supplierId) {
        if (name == null || name.isBlank()) {
            throw new IllegalArgumentException("Supplier name cannot be blank");
        }

        String normalizedName = name.trim();
        boolean exists = supplierRepository.existsByNameIgnoreCase(normalizedName);
        if (!exists) {
            return;
        }

        if (supplierId == null) {
            throw new IllegalArgumentException("Supplier with name '" + normalizedName + "' already exists");
        }

        supplierRepository.findById(supplierId).ifPresentOrElse(existing -> {
            if (!existing.getName().equalsIgnoreCase(normalizedName)) {
                throw new IllegalArgumentException("Supplier with name '" + normalizedName + "' already exists");
            }
        }, () -> {
            throw new ResourceNotFoundException("Supplier not found with id: " + supplierId);
        });
    }

    private String generateOrderNumber() {
        return "PO-" + LocalDateTime.now().format(ORDER_NUMBER_FORMAT);
    }

    private String generateBatchNumber(String orderNumber, int sequence) {
        return orderNumber + "-B" + sequence;
    }

    private String buildReceivingNotes(ProcurementOrder order, ProcurementOrderItem item) {
        StringBuilder notes = new StringBuilder("Поступление по заказу ").append(order.getOrderNumber());
        if (order.getNotes() != null && !order.getNotes().isBlank()) {
            notes.append("; ").append(order.getNotes());
        }
        if (item.getNotes() != null && !item.getNotes().isBlank()) {
            notes.append("; ").append(item.getNotes());
        }
        return notes.toString();
    }

    private int priorityRank(RestockPriority priority) {
        if (priority == null) {
            return 99;
        }

        return switch (priority) {
            case CRITICAL -> 0;
            case HIGH -> 1;
            case MEDIUM -> 2;
        };
    }
}