package com.omstu.bouquetservice.service;

import com.omstu.bouquetservice.dto.BouquetCategoryDto;
import com.omstu.bouquetservice.dto.CreateBouquetCategoryRequest;
import com.omstu.bouquetservice.mapper.BouquetMapper;
import com.omstu.bouquetservice.model.BouquetCategory;
import com.omstu.bouquetservice.repository.BouquetCategoryRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.cache.annotation.CacheEvict;
import org.springframework.cache.annotation.Cacheable;
import org.springframework.cache.annotation.Caching;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BouquetCategoryService {

    private final BouquetCategoryRepository categoryRepository;
    private final BouquetMapper mapper;

    @Cacheable(value = "bouquet-categories")
    @Transactional(readOnly = true)
    public List<BouquetCategoryDto> getAllCategories() {
        log.debug("Получение всех категорий букетов");
        return mapper.toCategoryDtoList(categoryRepository.findAllOrderBySortOrder());
    }

    @Cacheable(value = "bouquet-categories-active")
    @Transactional(readOnly = true)
    public List<BouquetCategoryDto> getActiveCategories() {
        log.debug("Получение активных категорий букетов");
        return mapper.toCategoryDtoList(categoryRepository.findByIsActiveTrueOrderBySortOrderAsc());
    }

    @Transactional(readOnly = true)
    public BouquetCategoryDto getCategoryById(Long id) {
        log.debug("Получение категории букетов по ID: {}", id);
        BouquetCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Категория не найдена: " + id));
        return mapper.toCategoryDto(category);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-categories", allEntries = true),
            @CacheEvict(value = "bouquet-categories-active", allEntries = true)
    })
    public BouquetCategoryDto createCategory(CreateBouquetCategoryRequest request) {
        log.info("Создание категории букетов: {}", request.getName());

        if (categoryRepository.existsByName(request.getName())) {
            throw new IllegalArgumentException("Категория с таким названием уже существует: " + request.getName());
        }

        BouquetCategory category = mapper.toCategory(request);
        category = categoryRepository.save(category);

        log.info("Категория букетов создана с ID: {}", category.getId());
        return mapper.toCategoryDto(category);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-categories", allEntries = true),
            @CacheEvict(value = "bouquet-categories-active", allEntries = true)
    })
    public BouquetCategoryDto updateCategory(Long id, CreateBouquetCategoryRequest request) {
        log.info("Обновление категории букетов ID: {}", id);

        BouquetCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Категория не найдена: " + id));

        category.setName(request.getName());
        category.setDescription(request.getDescription());
        if (request.getSortOrder() != null) {
            category.setSortOrder(request.getSortOrder());
        }

        category = categoryRepository.save(category);
        return mapper.toCategoryDto(category);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-categories", allEntries = true),
            @CacheEvict(value = "bouquet-categories-active", allEntries = true)
    })
    public void deleteCategory(Long id) {
        log.info("Удаление категории букетов ID: {}", id);

        if (!categoryRepository.existsById(id)) {
            throw new EntityNotFoundException("Категория не найдена: " + id);
        }

        categoryRepository.deleteById(id);
    }

    @Caching(evict = {
            @CacheEvict(value = "bouquet-categories", allEntries = true),
            @CacheEvict(value = "bouquet-categories-active", allEntries = true)
    })
    public BouquetCategoryDto toggleActive(Long id) {
        log.info("Переключение активности категории ID: {}", id);

        BouquetCategory category = categoryRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Категория не найдена: " + id));

        category.setIsActive(!category.getIsActive());
        category = categoryRepository.save(category);

        return mapper.toCategoryDto(category);
    }
}

