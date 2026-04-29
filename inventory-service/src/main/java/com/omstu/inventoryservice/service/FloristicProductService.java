package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.EffectivePriceDto;
import com.omstu.inventoryservice.dto.FefoAllocationPlanDto;
import com.omstu.inventoryservice.dto.FefoBatchAllocationDto;
import com.omstu.inventoryservice.dto.FefoConsumeRequestDto;
import com.omstu.inventoryservice.dto.FloristicProductDto;
import com.omstu.inventoryservice.exception.ResourceNotFoundException;
import com.omstu.inventoryservice.mapper.FloristicProductMapper;
import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.FreshnessReservation;
import com.omstu.inventoryservice.model.FreshnessReservationStatus;
import com.omstu.inventoryservice.model.MeasurementUnit;
import com.omstu.inventoryservice.model.ProductStatus;
import com.omstu.inventoryservice.model.Season;
import com.omstu.inventoryservice.repository.CategoryRepository;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import com.omstu.inventoryservice.repository.FreshnessReservationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.Objects;

@Service
@RequiredArgsConstructor
public class FloristicProductService {

    private final FloristicProductRepository floristicProductRepository;
    private final CategoryRepository categoryRepository;
    private final FreshnessCalendarRepository freshnessCalendarRepository;
    private final FreshnessReservationRepository freshnessReservationRepository;
    private final FreshnessCalendarService freshnessCalendarService;
    private final FloristicProductMapper floristicProductMapper;

    private enum FefoOperation {
        PLAN,
        RESERVE,
        CONSUME,
        WRITE_OFF,
        RELEASE
    }

    @Transactional(readOnly = true)
    public List<FloristicProductDto> getAllFloristicProducts() {
        return floristicProductMapper.toDtoList(floristicProductRepository.findAll());
    }

    @Transactional(readOnly = true)
    public Page<FloristicProductDto> getAllFloristicProducts(Pageable pageable) {
        return floristicProductRepository.findAll(pageable).map(floristicProductMapper::toDto);
    }

    @Transactional(readOnly = true)
    public FloristicProductDto getFloristicProductById(Long id) {
        FloristicProduct floristicProduct = floristicProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found with id: " + id));
        return floristicProductMapper.toDto(floristicProduct);
    }

    @Transactional(readOnly = true)
    public FloristicProductDto getFloristicProductByArticleNumber(String articleNumber) {
        FloristicProduct floristicProduct = (FloristicProduct) floristicProductRepository.findByArticleNumber(articleNumber)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found with article number: " + articleNumber));
        return floristicProductMapper.toDto(floristicProduct);
    }

    @Transactional(readOnly = true)
    public List<FloristicProductDto> getFloristicProductsBySeason(Season season) {
        return floristicProductMapper.toDtoList(floristicProductRepository.findBySeason(season));
    }

    @Transactional(readOnly = true)
    public Page<FloristicProductDto> getFloristicProductsBySeason(Season season, Pageable pageable) {
        return floristicProductRepository.findBySeason(season, pageable).map(floristicProductMapper::toDto);
    }

    @Transactional(readOnly = true)
    public List<FloristicProductDto> getSeasonalFloristicProducts() {
        return floristicProductMapper.toDtoList(floristicProductRepository.findByIsSeasonalTrue());
    }

    @Transactional(readOnly = true)
    public List<FloristicProductDto> getLowStockProducts() {
        return floristicProductMapper.toDtoList(floristicProductRepository.findLowStockProducts());
    }

    @Transactional(readOnly = true)
    public List<FloristicProductDto> getProductsWithLimitedFreshness(Integer days) {
        return floristicProductMapper.toDtoList(floristicProductRepository.findByFreshnessDaysLessThanEqual(days));
    }

    @Transactional(readOnly = true)
    public Page<FloristicProductDto> getFloristicProductsByCategoryAndMeasurementUnit(
            Long categoryId, MeasurementUnit measurementUnit, Pageable pageable) {
        Category category = categoryRepository.findById(categoryId)
                .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + categoryId));
        return floristicProductRepository.findByCategoryAndMeasurementUnit(category, measurementUnit, pageable)
                .map(floristicProductMapper::toDto);
    }

    @Transactional
    public FloristicProductDto createFloristicProduct(FloristicProductDto floristicProductDto) {
        // Verify that the category exists and is floristic
        if (floristicProductDto.getCategoryId() != null) {
            Category category = categoryRepository.findById(floristicProductDto.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + floristicProductDto.getCategoryId()));
            
            if (!category.getIsFloristic()) {
                throw new IllegalArgumentException("Category must be a floristic category");
            }
        }
        
        // Check if the article number already exists
        if (floristicProductRepository.existsByArticleNumber(floristicProductDto.getArticleNumber())) {
            throw new IllegalArgumentException("Product with article number " + floristicProductDto.getArticleNumber() + " already exists");
        }

        FloristicProduct floristicProduct = floristicProductMapper.toEntity(floristicProductDto);
        
        // Set default product status based on quantity if not provided
        if (floristicProduct.getStatus() == null) {
            floristicProduct.setStatus(determineProductStatus(floristicProduct.getQuantity()));
        }
        
        FloristicProduct savedProduct = floristicProductRepository.save(floristicProduct);
        return floristicProductMapper.toDto(savedProduct);
    }

    @Transactional
    public FloristicProductDto updateFloristicProduct(Long id, FloristicProductDto floristicProductDto) {
        FloristicProduct floristicProduct = floristicProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found with id: " + id));

        // Verify that the category exists and is floristic if changing it
        if (floristicProductDto.getCategoryId() != null && 
            !floristicProductDto.getCategoryId().equals(floristicProduct.getCategory().getId())) {
            
            Category category = categoryRepository.findById(floristicProductDto.getCategoryId())
                    .orElseThrow(() -> new ResourceNotFoundException("Category not found with id: " + floristicProductDto.getCategoryId()));
            
            if (!category.getIsFloristic()) {
                throw new IllegalArgumentException("Category must be a floristic category");
            }
        }

        // Check if updating to an existing article number that's not the current product's
        if (floristicProductDto.getArticleNumber() != null && 
            !floristicProductDto.getArticleNumber().equals(floristicProduct.getArticleNumber()) && 
            floristicProductRepository.existsByArticleNumber(floristicProductDto.getArticleNumber())) {
            throw new IllegalArgumentException("Product with article number " + floristicProductDto.getArticleNumber() + " already exists");
        }

        floristicProductMapper.updateFloristicProductFromDto(floristicProductDto, floristicProduct);
        
        // Update status based on quantity if status is not provided
        if (floristicProductDto.getStatus() == null) {
            floristicProduct.setStatus(determineProductStatus(floristicProduct.getQuantity()));
        }

        FloristicProduct updatedProduct = floristicProductRepository.save(floristicProduct);
        return floristicProductMapper.toDto(updatedProduct);
    }

    @Transactional
    public void deleteFloristicProduct(Long id) {
        if (!floristicProductRepository.existsById(id)) {
            throw new ResourceNotFoundException("Floristic product not found with id: " + id);
        }
        floristicProductRepository.deleteById(id);
    }
    
    @Transactional
    public FloristicProductDto updateFloristicProductQuantity(Long id, Integer quantity) {
        FloristicProduct floristicProduct = floristicProductRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found with id: " + id));
        
        floristicProduct.setQuantity(quantity);
        floristicProduct.setStatus(determineProductStatus(quantity));
        
        FloristicProduct updatedProduct = floristicProductRepository.save(floristicProduct);
        return floristicProductMapper.toDto(updatedProduct);
    }
    
    /**
     * Устанавливает скидку на продукт (ручная или от ML).
     */
    @Transactional
    public FloristicProductDto setDiscount(Long productId, Integer discountPercent) {
        FloristicProduct product = floristicProductRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found: " + productId));

        product.setDiscountPercent(Math.max(0, Math.min(100, discountPercent)));
        FloristicProduct saved = floristicProductRepository.save(product);
        return floristicProductMapper.toDto(saved);
    }

    /**
     * Возвращает эффективную цену цветка с учётом скидки самой старой активной партии (FEFO).
     * Если партий нет — используется discountPercent на самом продукте.
     */
    @Transactional(readOnly = true)
    public EffectivePriceDto getEffectivePrice(Long productId) {
        FloristicProduct product = floristicProductRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found: " + productId));

        BigDecimal originalPrice = product.getPrice() != null ? product.getPrice() : BigDecimal.ZERO;

        List<FreshnessCalendar> batches = getFefoCandidates(productId);
        int discount;
        String source;
        if (!batches.isEmpty()) {
            FreshnessCalendar oldest = batches.get(0);
            discount = oldest.getDiscountPercentage() != null ? oldest.getDiscountPercentage() : 0;
            source = discount > 0 ? "batch-fefo" : "no-discount";
        } else {
            discount = product.getDiscountPercent() != null ? product.getDiscountPercent() : 0;
            source = discount > 0 ? "manual" : "no-discount";
        }

        BigDecimal multiplier = BigDecimal.valueOf(100 - discount)
                .divide(BigDecimal.valueOf(100), 4, RoundingMode.HALF_UP);
        BigDecimal effectivePrice = originalPrice.multiply(multiplier).setScale(2, RoundingMode.HALF_UP);

        return EffectivePriceDto.builder()
                .productId(productId)
                .productName(product.getName())
                .originalPrice(originalPrice)
                .discountPercentage(discount)
                .effectivePrice(effectivePrice)
                .discountSource(source)
                .build();
    }

    /**
     * Строит FEFO-план распределения партий для указанного количества цветов.
     *
     * Алгоритм:
     * 1. Сначала берём партии с ближайшей датой истечения.
     * 2. При равной дате истечения предпочитаем более высокую скидку.
     * 3. Затем берём более раннюю дату поставки и более раннюю запись.
     */
    @Transactional(readOnly = true)
    public FefoAllocationPlanDto getFefoAllocationPlan(Long productId, Integer requestedQuantity) {
        if (requestedQuantity == null || requestedQuantity <= 0) {
            throw new IllegalArgumentException("Requested quantity must be greater than zero");
        }

        FloristicProduct product = floristicProductRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found: " + productId));

        List<FreshnessCalendar> batches = getFefoCandidates(productId);
        List<FefoBatchAllocationDto> allocations = new ArrayList<>();

        int remaining = requestedQuantity;
        int availableQuantity = batches.stream()
                .mapToInt(FreshnessCalendar::getAvailableQuantity)
                .sum();

        int sequence = 1;
        for (FreshnessCalendar batch : batches) {
            if (remaining <= 0) {
                break;
            }

            int batchQuantity = batch.getAvailableQuantity();
            if (batchQuantity <= 0) {
                continue;
            }

            int allocated = Math.min(batchQuantity, remaining);
            remaining -= allocated;

            allocations.add(FefoBatchAllocationDto.builder()
                    .sequence(sequence++)
                    .freshnessId(batch.getId())
                    .flowerId(batch.getFlowerId())
                    .flowerName(product.getName())
                    .batchNumber(batch.getBatchNumber())
                    .availableQuantity(batchQuantity)
                    .allocatedQuantity(allocated)
                    .remainingQuantityAfterAllocation(Math.max(0, batchQuantity - allocated))
                    .deliveryDate(batch.getDeliveryDate())
                    .expiryDate(batch.getExpiryDate())
                    .freshnessStatus(batch.getFreshnessStatus())
                    .discountPercentage(Optional.ofNullable(batch.getDiscountPercentage()).orElse(0))
                    .build());
        }

        int fulfilledQuantity = requestedQuantity - remaining;

        return FefoAllocationPlanDto.builder()
                .productId(productId)
                .productName(product.getName())
                .requestedQuantity(requestedQuantity)
                .availableQuantity(availableQuantity)
                .fulfilledQuantity(fulfilledQuantity)
                .shortageQuantity(remaining)
                .fullyAllocated(remaining == 0)
                .operationType("PLAN")
                .appliedAt(LocalDateTime.now())
                .selectionPolicy("expiryDate ASC, discountPercentage DESC, deliveryDate ASC, id ASC; expired batches excluded")
                .batchAllocations(allocations)
                .build();
    }

    @Transactional
    public FefoAllocationPlanDto reserveByFefo(Long productId, FefoConsumeRequestDto request) {
        return applyFefoOperation(productId, request, FefoOperation.RESERVE);
    }

    @Transactional
    public FefoAllocationPlanDto consumeByFefo(Long productId, FefoConsumeRequestDto request) {
        return applyFefoOperation(productId, request, FefoOperation.CONSUME);
    }

    @Transactional
    public FefoAllocationPlanDto writeOffByFefo(Long productId, FefoConsumeRequestDto request) {
        return applyFefoOperation(productId, request, FefoOperation.WRITE_OFF);
    }

    @Transactional
    public FefoAllocationPlanDto releaseFefoReservation(Long productId, FefoConsumeRequestDto request) {
        return applyFefoOperation(productId, request, FefoOperation.RELEASE);
    }

    private FefoAllocationPlanDto applyFefoOperation(Long productId, FefoConsumeRequestDto request, FefoOperation operation) {
        if (request == null || request.getQuantity() == null || request.getQuantity() <= 0) {
            throw new IllegalArgumentException("Requested quantity must be greater than zero");
        }

        FloristicProduct product = floristicProductRepository.findById(productId)
                .orElseThrow(() -> new ResourceNotFoundException("Floristic product not found: " + productId));

        List<FreshnessCalendar> batches = getFefoCandidates(productId);
        int availableQuantity = batches.stream()
                .mapToInt(FreshnessCalendar::getAvailableQuantity)
                .sum();

        return switch (operation) {
            case RESERVE -> reserveFefo(product, request, batches, availableQuantity);
            case CONSUME -> hasReference(request)
                    ? consumeReservedFefo(product, request)
                    : applyAvailableFefoOperation(product, request, batches, availableQuantity, false, "CONSUME");
            case WRITE_OFF -> hasReference(request)
                    ? consumeReservedFefo(product, request, true)
                    : applyAvailableFefoOperation(product, request, batches, availableQuantity, true, "WRITE_OFF");
            case RELEASE -> releaseReservationFefo(product, request);
            case PLAN -> getFefoAllocationPlan(productId, request.getQuantity());
        };
    }

    private FefoAllocationPlanDto reserveFefo(
            FloristicProduct product,
            FefoConsumeRequestDto request,
            List<FreshnessCalendar> batches,
            int availableQuantity
    ) {
        validateReference(request);

        String reason = resolveReason(request.getReason(), "Резерв для задания " + request.getReferenceType() + "#" + request.getReferenceId());
        List<FefoBatchAllocationDto> allocations = new ArrayList<>();

        int remaining = request.getQuantity();
        for (FreshnessCalendar batch : batches) {
            if (remaining <= 0) {
                break;
            }

            int batchAvailableQuantity = batch.getAvailableQuantity();
            if (batchAvailableQuantity <= 0) {
                continue;
            }

            int allocated = Math.min(batchAvailableQuantity, remaining);
            if (allocated <= 0) {
                continue;
            }

            batch.reserveQuantity(allocated, reason);
            freshnessCalendarRepository.save(batch);
            freshnessReservationRepository.save(createReservation(batch, request, allocated, reason));

            remaining -= allocated;
            allocations.add(buildAllocationDto(batch, product, batchAvailableQuantity, allocated, remaining));
        }

        if (remaining > 0) {
            throw new IllegalStateException("Недостаточно свободного остатка для резерва");
        }

        freshnessCalendarService.refreshProductState(product.getId());

        return buildFefoResponse(product, request, availableQuantity, request.getQuantity(), request.getQuantity(), true, "RESERVE", allocations);
    }

    private FefoAllocationPlanDto releaseReservationFefo(FloristicProduct product, FefoConsumeRequestDto request) {
        validateReference(request);

        List<FreshnessReservation> reservations = loadActiveReservations(product.getId(), request);
        int reservedQuantity = reservations.stream().mapToInt(reservation -> Optional.ofNullable(reservation.getReservedQuantity()).orElse(0)).sum();
        if (reservedQuantity <= 0) {
            throw new IllegalStateException("Нет активного резерва для указанного задания");
        }

        int releaseQuantity = request.getQuantity();
        if (releaseQuantity > reservedQuantity) {
            throw new IllegalArgumentException("Cannot release more than reserved quantity");
        }

        String reason = resolveReason(request.getReason(), "Снятие резерва для задания " + request.getReferenceType() + "#" + request.getReferenceId());
        List<FefoBatchAllocationDto> allocations = new ArrayList<>();
        int remaining = releaseQuantity;

        for (FreshnessReservation reservation : reservations) {
            if (remaining <= 0) {
                break;
            }

            int reservationQuantity = Optional.ofNullable(reservation.getReservedQuantity()).orElse(0);
            if (reservationQuantity <= 0) {
                continue;
            }

            int released = Math.min(reservationQuantity, remaining);
            FreshnessCalendar batch = reservation.getFreshness();
            int batchAvailableBefore = batch.getAvailableQuantity();

            batch.releaseReservedQuantity(released, reason);
            reservation.releaseReservedQuantity(released, reason);

            freshnessCalendarRepository.save(batch);
            freshnessReservationRepository.save(reservation);

            remaining -= released;
            allocations.add(buildAllocationDto(batch, product, batchAvailableBefore, released, remaining));
        }

        freshnessCalendarService.refreshProductState(product.getId());

        return buildFefoResponse(product, request, reservedQuantity, releaseQuantity, releaseQuantity, true, "RELEASE", allocations);
    }

    private FefoAllocationPlanDto consumeReservedFefo(FloristicProduct product, FefoConsumeRequestDto request) {
        return consumeReservedFefo(product, request, false);
    }

    private FefoAllocationPlanDto consumeReservedFefo(FloristicProduct product, FefoConsumeRequestDto request, boolean writeOff) {
        validateReference(request);

        List<FreshnessReservation> reservations = loadActiveReservations(product.getId(), request);
        int reservedQuantity = reservations.stream().mapToInt(reservation -> Optional.ofNullable(reservation.getReservedQuantity()).orElse(0)).sum();
        if (reservedQuantity <= 0) {
            throw new IllegalStateException("Нет активного резерва для указанного задания");
        }

        if (request.getQuantity() > reservedQuantity) {
            throw new IllegalArgumentException("Cannot consume more than reserved quantity");
        }

        String defaultReason = writeOff
                ? "Списание по заданию " + request.getReferenceType() + "#" + request.getReferenceId()
                : "Потребление по заданию " + request.getReferenceType() + "#" + request.getReferenceId();
        String reason = resolveReason(request.getReason(), defaultReason);

        List<FefoBatchAllocationDto> allocations = new ArrayList<>();
        int remaining = request.getQuantity();

        for (FreshnessReservation reservation : reservations) {
            if (remaining <= 0) {
                break;
            }

            int reservationQuantity = Optional.ofNullable(reservation.getReservedQuantity()).orElse(0);
            if (reservationQuantity <= 0) {
                continue;
            }

            int allocated = Math.min(reservationQuantity, remaining);
            FreshnessCalendar batch = reservation.getFreshness();
            int batchAvailableBefore = batch.getAvailableQuantity();

            if (writeOff) {
                batch.writeOffReservedQuantity(allocated, reason);
                reservation.writeOffReservedQuantity(allocated, reason);
            } else {
                batch.consumeReservedQuantity(allocated, reason);
                reservation.consumeReservedQuantity(allocated, reason);
            }

            freshnessCalendarRepository.save(batch);
            freshnessReservationRepository.save(reservation);

            remaining -= allocated;
            allocations.add(buildAllocationDto(batch, product, batchAvailableBefore, allocated, remaining));
        }

        freshnessCalendarService.refreshProductState(product.getId());

        String operationType = writeOff ? "WRITE_OFF" : "CONSUME";
        return buildFefoResponse(product, request, reservedQuantity, request.getQuantity(), request.getQuantity(), true, operationType, allocations);
    }

    private FefoAllocationPlanDto applyAvailableFefoOperation(
            FloristicProduct product,
            FefoConsumeRequestDto request,
            List<FreshnessCalendar> batches,
            int availableQuantity,
            boolean writeOff,
            String operationType
    ) {
        List<FefoBatchAllocationDto> allocations = new ArrayList<>();

        int remaining = request.getQuantity();
        for (FreshnessCalendar batch : batches) {
            if (remaining <= 0) {
                break;
            }

            int batchAvailableQuantity = batch.getAvailableQuantity();
            if (batchAvailableQuantity <= 0) {
                continue;
            }

            int allocated = Math.min(batchAvailableQuantity, remaining);
            if (allocated <= 0) {
                continue;
            }

            if (writeOff) {
                batch.writeOffQuantity(allocated, request.getReason());
            } else {
                batch.consumeQuantity(allocated, request.getReason());
            }
            freshnessCalendarRepository.save(batch);

            remaining -= allocated;
            allocations.add(buildAllocationDto(batch, product, batchAvailableQuantity, allocated, remaining));
        }

        freshnessCalendarService.refreshProductState(product.getId());

        return buildFefoResponse(product, request, availableQuantity, request.getQuantity(), request.getQuantity() - remaining, remaining == 0, operationType, allocations);
    }

    private FefoAllocationPlanDto buildFefoResponse(
            FloristicProduct product,
            FefoConsumeRequestDto request,
            int availableQuantity,
            int requestedQuantity,
            int fulfilledQuantity,
            boolean fullyAllocated,
            String operationType,
            List<FefoBatchAllocationDto> allocations
    ) {
        return FefoAllocationPlanDto.builder()
                .productId(product.getId())
                .productName(product.getName())
                .requestedQuantity(requestedQuantity)
                .availableQuantity(availableQuantity)
                .fulfilledQuantity(fulfilledQuantity)
                .shortageQuantity(Math.max(0, requestedQuantity - fulfilledQuantity))
                .fullyAllocated(fullyAllocated)
                .operationType(operationType)
                .referenceType(request != null ? request.getReferenceType() : null)
                .referenceId(request != null ? request.getReferenceId() : null)
                .appliedAt(LocalDateTime.now())
                .selectionPolicy("expiryDate ASC, discountPercentage DESC, deliveryDate ASC, id ASC; expired batches excluded")
                .batchAllocations(allocations)
                .build();
    }

    private FefoBatchAllocationDto buildAllocationDto(
            FreshnessCalendar batch,
            FloristicProduct product,
            int batchAvailableQuantity,
            int allocated,
            int remaining
    ) {
        return FefoBatchAllocationDto.builder()
                .freshnessId(batch.getId())
                .flowerId(batch.getFlowerId())
                .flowerName(product.getName())
                .batchNumber(batch.getBatchNumber())
                .availableQuantity(batchAvailableQuantity)
                .allocatedQuantity(allocated)
                .remainingQuantityAfterAllocation(Math.max(0, batchAvailableQuantity - allocated))
                .deliveryDate(batch.getDeliveryDate())
                .expiryDate(batch.getExpiryDate())
                .freshnessStatus(batch.getFreshnessStatus())
                .discountPercentage(Optional.ofNullable(batch.getDiscountPercentage()).orElse(0))
                .build();
    }

    private FreshnessReservation createReservation(
            FreshnessCalendar batch,
            FefoConsumeRequestDto request,
            int reservedQuantity,
            String reason
    ) {
        FreshnessReservation reservation = new FreshnessReservation();
        reservation.setFreshness(batch);
        reservation.setReferenceType(request.getReferenceType());
        reservation.setReferenceId(request.getReferenceId());
        reservation.setReservedQuantity(reservedQuantity);
        reservation.setReason(reason);
        return reservation;
    }

    private List<FreshnessReservation> loadActiveReservations(Long productId, FefoConsumeRequestDto request) {
        return freshnessReservationRepository.findActiveReservationsByFlowerId(productId).stream()
                .filter(reservation -> matchesReference(reservation, request))
                .toList();
    }

    private boolean hasReference(FefoConsumeRequestDto request) {
        return request != null
                && request.getReferenceType() != null
                && !request.getReferenceType().isBlank()
                && request.getReferenceId() != null;
    }

    private void validateReference(FefoConsumeRequestDto request) {
        if (!hasReference(request)) {
            throw new IllegalArgumentException("Reference type and reference id are required for reservation operations");
        }
    }

    private boolean matchesReference(FreshnessReservation reservation, FefoConsumeRequestDto request) {
        return reservation.getStatus() == FreshnessReservationStatus.ACTIVE
                && Objects.equals(reservation.getReferenceType(), request.getReferenceType())
                && Objects.equals(reservation.getReferenceId(), request.getReferenceId());
    }

    private String resolveReason(String reason, String defaultReason) {
        return (reason == null || reason.isBlank()) ? defaultReason : reason;
    }

    private List<FreshnessCalendar> getFefoCandidates(Long productId) {
        LocalDate today = LocalDate.now();
        Comparator<FreshnessCalendar> fefoComparator = Comparator
                .comparing(FreshnessCalendar::getExpiryDate, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(batch -> Optional.ofNullable(batch.getDiscountPercentage()).orElse(0), Comparator.reverseOrder())
                .thenComparing(FreshnessCalendar::getDeliveryDate, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(FreshnessCalendar::getCreatedAt, Comparator.nullsLast(Comparator.naturalOrder()))
                .thenComparing(FreshnessCalendar::getId, Comparator.nullsLast(Comparator.naturalOrder()));

        return freshnessCalendarRepository.findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(productId).stream()
                .filter(batch -> batch.getExpiryDate() != null && !batch.getExpiryDate().isBefore(today))
            .filter(batch -> batch.getAvailableQuantity() > 0)
                .sorted(fefoComparator)
                .toList();
    }

    private ProductStatus determineProductStatus(Integer quantity) {
        if (quantity == null || quantity == 0) {
            return ProductStatus.OUT_OF_STOCK;
        } else if (quantity < 3) {
            return ProductStatus.CRITICAL;
        } else if (quantity < 5) {
            return ProductStatus.LOW_STOCK;
        } else {
            return ProductStatus.AVAILABLE;
        }
    }
}
