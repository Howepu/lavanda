package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.EffectivePriceDto;
import com.omstu.inventoryservice.dto.FefoAllocationPlanDto;
import com.omstu.inventoryservice.dto.FefoBatchAllocationDto;
import com.omstu.inventoryservice.dto.FloristicProductDto;
import com.omstu.inventoryservice.exception.ResourceNotFoundException;
import com.omstu.inventoryservice.mapper.FloristicProductMapper;
import com.omstu.inventoryservice.model.Category;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.MeasurementUnit;
import com.omstu.inventoryservice.model.ProductStatus;
import com.omstu.inventoryservice.model.Season;
import com.omstu.inventoryservice.repository.CategoryRepository;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class FloristicProductService {

    private final FloristicProductRepository floristicProductRepository;
    private final CategoryRepository categoryRepository;
    private final FreshnessCalendarRepository freshnessCalendarRepository;
    private final FloristicProductMapper floristicProductMapper;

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
                .mapToInt(batch -> Optional.ofNullable(batch.getQuantity()).orElse(0))
                .sum();

        int sequence = 1;
        for (FreshnessCalendar batch : batches) {
            if (remaining <= 0) {
                break;
            }

            int batchQuantity = Optional.ofNullable(batch.getQuantity()).orElse(0);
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
                    .remainingQuantityAfterAllocation(remaining)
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
                .selectionPolicy("expiryDate ASC, discountPercentage DESC, deliveryDate ASC, id ASC; expired batches excluded")
                .batchAllocations(allocations)
                .build();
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
                .filter(batch -> batch.getQuantity() != null && batch.getQuantity() > 0)
                .sorted(fefoComparator)
                .toList();
    }

    private ProductStatus determineProductStatus(Integer quantity) {
        if (quantity == null || quantity == 0) {
            return ProductStatus.OUT_OF_STOCK;
        } else if (quantity < 5) {
            return ProductStatus.LOW_STOCK;
        } else if (quantity < 3) {
            return ProductStatus.CRITICAL;
        } else {
            return ProductStatus.AVAILABLE;
        }
    }
}
