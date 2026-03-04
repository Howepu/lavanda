package com.omstu.bouquetservice.service;

import com.omstu.bouquetservice.client.InventoryClient;
import com.omstu.bouquetservice.dto.*;
import com.omstu.bouquetservice.mapper.BouquetMapper;
import com.omstu.bouquetservice.model.*;
import com.omstu.bouquetservice.repository.*;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BouquetTemplateService {

    private final BouquetTemplateRepository templateRepository;
    private final BouquetCategoryRepository categoryRepository;
    private final BouquetIngredientRepository ingredientRepository;
    private final BouquetMapper mapper;
    private final InventoryClient inventoryClient;

    @Transactional(readOnly = true)
    public Page<BouquetTemplateDto> getAllTemplates(int page, int size, String sortBy, String sortDir) {
        log.debug("Получение всех шаблонов букетов: page={}, size={}", page, size);
        Sort sort = Sort.by(Sort.Direction.fromString(sortDir), sortBy);
        Pageable pageable = PageRequest.of(page, size, sort);
        return templateRepository.findAll(pageable).map(mapper::toTemplateDto);
    }

    @Transactional(readOnly = true)
    public Page<BouquetTemplateDto> getActiveTemplates(int page, int size) {
        log.debug("Получение активных шаблонов букетов");
        Pageable pageable = PageRequest.of(page, size, Sort.by("name"));
        return templateRepository.findByIsActiveTrue(pageable).map(mapper::toTemplateDto);
    }

    @Transactional(readOnly = true)
    public Page<BouquetTemplateDto> getTemplatesByCategory(Long categoryId, int page, int size) {
        log.debug("Получение шаблонов по категории: {}", categoryId);
        Pageable pageable = PageRequest.of(page, size, Sort.by("name"));
        return templateRepository.findByCategoryIdAndIsActiveTrue(categoryId, pageable).map(mapper::toTemplateDto);
    }

    @Cacheable(value = "bouquet-template-by-id", key = "#id")
    @Transactional(readOnly = true)
    public BouquetTemplateDto getTemplateById(Long id) {
        log.debug("Получение шаблона букета по ID: {}", id);
        BouquetTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + id));
        return mapper.toTemplateDto(template);
    }

    @Transactional(readOnly = true)
    public BouquetTemplateDto getTemplateByArticle(String articleNumber) {
        log.debug("Получение шаблона букета по артикулу: {}", articleNumber);
        BouquetTemplate template = templateRepository.findByArticleNumber(articleNumber)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + articleNumber));
        return mapper.toTemplateDto(template);
    }

    @Cacheable(value = "bouquet-top-selling", key = "#limit")
    @Transactional(readOnly = true)
    public List<BouquetTemplateDto> getTopSelling(int limit) {
        log.debug("Получение топ-{} продаваемых букетов", limit);
        return mapper.toTemplateDtoList(
                templateRepository.findTopSelling(PageRequest.of(0, limit))
        );
    }

    @Cacheable(value = "bouquet-top-rated", key = "#limit")
    @Transactional(readOnly = true)
    public List<BouquetTemplateDto> getTopRated(int limit) {
        log.debug("Получение топ-{} букетов по рейтингу", limit);
        return mapper.toTemplateDtoList(
                templateRepository.findTopRated(PageRequest.of(0, limit))
        );
    }

    @Transactional(readOnly = true)
    public Page<BouquetTemplateDto> searchTemplates(String query, int page, int size) {
        log.debug("Поиск шаблонов букетов: {}", query);
        Pageable pageable = PageRequest.of(page, size);
        return templateRepository.search(query, pageable).map(mapper::toTemplateDto);
    }

    @Transactional(readOnly = true)
    public Page<BouquetTemplateDto> getByPriceRange(BigDecimal minPrice, BigDecimal maxPrice, int page, int size) {
        log.debug("Получение букетов в ценовом диапазоне: {} - {}", minPrice, maxPrice);
        Pageable pageable = PageRequest.of(page, size, Sort.by("basePrice"));
        return templateRepository.findByPriceRange(minPrice, maxPrice, pageable).map(mapper::toTemplateDto);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-templates", allEntries = true),
            @CacheEvict(value = "bouquet-top-selling", allEntries = true),
            @CacheEvict(value = "bouquet-top-rated", allEntries = true)
    })
    public BouquetTemplateDto createTemplate(CreateBouquetTemplateRequest request) {
        log.info("Создание шаблона букета: {}", request.getName());

        if (request.getArticleNumber() != null && templateRepository.existsByArticleNumber(request.getArticleNumber())) {
            throw new IllegalArgumentException("Артикул уже существует: " + request.getArticleNumber());
        }

        BouquetTemplate template = mapper.toTemplate(request);

        // Set category
        if (request.getCategoryId() != null) {
            BouquetCategory category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new EntityNotFoundException("Категория не найдена: " + request.getCategoryId()));
            template.setCategory(category);
        }

        // Generate article number if not provided
        if (template.getArticleNumber() == null || template.getArticleNumber().isEmpty()) {
            template.setArticleNumber(generateArticleNumber());
        }

        template = templateRepository.save(template);

        // Add ingredients
        if (request.getIngredients() != null && !request.getIngredients().isEmpty()) {
            for (CreateBouquetIngredientRequest ingredientRequest : request.getIngredients()) {
                BouquetIngredient ingredient = mapper.toIngredient(ingredientRequest);
                ingredient.setBouquetTemplate(template);
                template.getIngredients().add(ingredient);
            }

            // Calculate cost price
            template.setCostPrice(template.calculateCostPrice());
            template = templateRepository.save(template);
        }

        log.info("Шаблон букета создан с ID: {}", template.getId());
        return mapper.toTemplateDto(template);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-template-by-id", key = "#id"),
            @CacheEvict(value = "bouquet-templates", allEntries = true),
            @CacheEvict(value = "bouquet-top-selling", allEntries = true),
            @CacheEvict(value = "bouquet-top-rated", allEntries = true)
    })
    public BouquetTemplateDto updateTemplate(Long id, CreateBouquetTemplateRequest request) {
        log.info("Обновление шаблона букета ID: {}", id);

        BouquetTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + id));

        template.setName(request.getName());
        template.setDescription(request.getDescription());
        template.setBasePrice(request.getBasePrice());

        if (request.getMarkupPercent() != null) {
            template.setMarkupPercent(request.getMarkupPercent());
        }
        if (request.getAssemblyTimeMinutes() != null) {
            template.setAssemblyTimeMinutes(request.getAssemblyTimeMinutes());
        }
        if (request.getComplexityLevel() != null) {
            template.setComplexityLevel(request.getComplexityLevel());
        }
        if (request.getImageUrl() != null) {
            template.setImageUrl(request.getImageUrl());
        }
        if (request.getIsSeasonal() != null) {
            template.setIsSeasonal(request.getIsSeasonal());
        }
        if (request.getSeason() != null) {
            template.setSeason(request.getSeason());
        }

        // Update category
        if (request.getCategoryId() != null) {
            BouquetCategory category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new EntityNotFoundException("Категория не найдена: " + request.getCategoryId()));
            template.setCategory(category);
        }

        // Update ingredients
        if (request.getIngredients() != null) {
            template.getIngredients().clear();
            for (CreateBouquetIngredientRequest ingredientRequest : request.getIngredients()) {
                BouquetIngredient ingredient = mapper.toIngredient(ingredientRequest);
                ingredient.setBouquetTemplate(template);
                template.getIngredients().add(ingredient);
            }
            template.setCostPrice(template.calculateCostPrice());
        }

        template = templateRepository.save(template);
        return mapper.toTemplateDto(template);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-template-by-id", key = "#id"),
            @CacheEvict(value = "bouquet-templates", allEntries = true),
            @CacheEvict(value = "bouquet-top-selling", allEntries = true),
            @CacheEvict(value = "bouquet-top-rated", allEntries = true)
    })
    public void deleteTemplate(Long id) {
        log.info("Удаление шаблона букета ID: {}", id);

        if (!templateRepository.existsById(id)) {
            throw new EntityNotFoundException("Шаблон букета не найден: " + id);
        }

        templateRepository.deleteById(id);
    }

    public BouquetTemplateDto toggleActive(Long id) {
        log.info("Переключение активности шаблона ID: {}", id);

        BouquetTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + id));

        template.setIsActive(!template.getIsActive());
        template = templateRepository.save(template);

        return mapper.toTemplateDto(template);
    }

    public BouquetTemplateDto incrementSalesCount(Long id) {
        BouquetTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + id));

        template.setSalesCount(template.getSalesCount() + 1);
        template = templateRepository.save(template);

        return mapper.toTemplateDto(template);
    }

    public BouquetTemplateDto updateRating(Long id, Double newRating) {
        BouquetTemplate template = templateRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + id));

        // Simple average update (can be improved with weighted average)
        double currentRating = template.getRating() != null ? template.getRating() : 0.0;
        int count = template.getSalesCount() != null ? template.getSalesCount() : 0;

        double updatedRating = (currentRating * count + newRating) / (count + 1);
        template.setRating(updatedRating);
        template = templateRepository.save(template);

        return mapper.toTemplateDto(template);
    }

    /**
     * Пересчитывает себестоимость и цену букета с учётом скидок на цветы за свежесть.
     * Запрашивает effective-price из inventory-service для каждого ингредиента типа FLOWER.
     */
    public RecalculatedPriceDto recalculateCostWithFreshness(Long templateId) {
        log.info("Пересчёт себестоимости букета с учётом свежести: templateId={}", templateId);

        BouquetTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + templateId));

        BigDecimal originalCostPrice = template.getCostPrice() != null ? template.getCostPrice() : BigDecimal.ZERO;
        BigDecimal originalBasePrice = template.getBasePrice() != null ? template.getBasePrice() : BigDecimal.ZERO;

        List<RecalculatedPriceDto.IngredientPriceChange> changes = new ArrayList<>();
        BigDecimal newCostPrice = BigDecimal.ZERO;
        int discountedCount = 0;

        for (BouquetIngredient ingredient : template.getIngredients()) {
            BigDecimal originalUnitPrice = ingredient.getUnitPrice() != null ? ingredient.getUnitPrice() : BigDecimal.ZERO;
            BigDecimal quantity = ingredient.getQuantity() != null ? ingredient.getQuantity() : BigDecimal.ONE;
            BigDecimal effectiveUnitPrice = originalUnitPrice;
            int discount = 0;

            Optional<InventoryClient.EffectivePriceResponse> priceOpt =
                    inventoryClient.getEffectivePrice(ingredient.getMaterialId());

            if (priceOpt.isPresent()) {
                effectiveUnitPrice = priceOpt.get().getEffectivePrice();
                discount = priceOpt.get().getDiscountPercentage();
                if (discount > 0) {
                    discountedCount++;
                }
                ingredient.setUnitPrice(effectiveUnitPrice);
                ingredient.setTotalPrice(effectiveUnitPrice.multiply(quantity));
            }

            BigDecimal originalTotal = originalUnitPrice.multiply(quantity);
            BigDecimal newTotal = effectiveUnitPrice.multiply(quantity);
            newCostPrice = newCostPrice.add(newTotal);

            changes.add(RecalculatedPriceDto.IngredientPriceChange.builder()
                    .materialId(ingredient.getMaterialId())
                    .materialName(ingredient.getMaterialName())
                    .ingredientType(ingredient.getIngredientType() != null ? ingredient.getIngredientType().name() : "UNKNOWN")
                    .originalUnitPrice(originalUnitPrice)
                    .effectiveUnitPrice(effectiveUnitPrice)
                    .discountPercentage(discount)
                    .quantity(quantity)
                    .originalTotal(originalTotal)
                    .newTotal(newTotal)
                    .build());
        }

        template.setCostPrice(newCostPrice);

        BigDecimal markup = template.getMarkupPercent() != null ? template.getMarkupPercent() : BigDecimal.valueOf(50);
        BigDecimal newBasePrice = newCostPrice.add(
                newCostPrice.multiply(markup).divide(BigDecimal.valueOf(100), 2, RoundingMode.HALF_UP)
        );
        template.setBasePrice(newBasePrice);

        templateRepository.save(template);

        log.info("Букет {} пересчитан: costPrice {} → {}, basePrice {} → {} ({} ингредиентов со скидкой)",
                template.getName(), originalCostPrice, newCostPrice, originalBasePrice, newBasePrice, discountedCount);

        return RecalculatedPriceDto.builder()
                .templateId(templateId)
                .templateName(template.getName())
                .originalCostPrice(originalCostPrice)
                .newCostPrice(newCostPrice)
                .originalBasePrice(originalBasePrice)
                .newBasePrice(newBasePrice)
                .markupPercent(markup)
                .discountedIngredientsCount(discountedCount)
                .ingredientChanges(changes)
                .build();
    }

    /**
     * Пересчитывает все букеты, содержащие указанный материал.
     * Вызывается после изменения скидки на цветок.
     */
    public List<RecalculatedPriceDto> recalculateByMaterial(Long materialId) {
        log.info("Пересчёт всех букетов с материалом: materialId={}", materialId);

        List<BouquetIngredient> ingredients = ingredientRepository.findByMaterialId(materialId);
        List<Long> templateIds = ingredients.stream()
                .map(i -> i.getBouquetTemplate().getId())
                .distinct()
                .toList();

        List<RecalculatedPriceDto> results = new ArrayList<>();
        for (Long templateId : templateIds) {
            try {
                results.add(recalculateCostWithFreshness(templateId));
            } catch (Exception e) {
                log.warn("Не удалось пересчитать букет {}: {}", templateId, e.getMessage());
            }
        }

        log.info("Пересчитано {} букетов для материала {}", results.size(), materialId);
        return results;
    }

    private String generateArticleNumber() {
        long count = templateRepository.count() + 1;
        return String.format("BQ-%05d", count);
    }
}

