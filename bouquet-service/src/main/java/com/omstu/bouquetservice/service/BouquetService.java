package com.omstu.bouquetservice.service;

import com.omstu.bouquetservice.dto.BouquetDto;
import com.omstu.bouquetservice.mapper.BouquetMapper;
import com.omstu.bouquetservice.model.*;
import com.omstu.bouquetservice.repository.BouquetRepository;
import com.omstu.bouquetservice.repository.BouquetTemplateRepository;
import jakarta.persistence.EntityNotFoundException;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
@Transactional
public class BouquetService {

    private final BouquetRepository bouquetRepository;
    private final BouquetTemplateRepository templateRepository;
    private final BouquetMapper mapper;

    @Transactional(readOnly = true)
    public Page<BouquetDto> getAllBouquets(int page, int size) {
        log.debug("Получение всех букетов: page={}, size={}", page, size);
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return bouquetRepository.findAll(pageable).map(mapper::toBouquetDto);
    }

    @Transactional(readOnly = true)
    public Page<BouquetDto> getBouquetsByStatus(BouquetStatus status, int page, int size) {
        log.debug("Получение букетов по статусу: {}", status);
        Pageable pageable = PageRequest.of(page, size, Sort.by(Sort.Direction.DESC, "createdAt"));
        return bouquetRepository.findByStatus(status, pageable).map(mapper::toBouquetDto);
    }

    @Transactional(readOnly = true)
    public BouquetDto getBouquetById(Long id) {
        log.debug("Получение букета по ID: {}", id);
        Bouquet bouquet = bouquetRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Букет не найден: " + id));
        return mapper.toBouquetDto(bouquet);
    }

    @Transactional(readOnly = true)
    public List<BouquetDto> getBouquetsByOrderId(Long orderId) {
        log.debug("Получение букетов по заказу: {}", orderId);
        return mapper.toBouquetDtoList(bouquetRepository.findByOrderId(orderId));
    }

    @Transactional(readOnly = true)
    public List<BouquetDto> getBouquetsByFloristId(Long floristId) {
        log.debug("Получение букетов флориста: {}", floristId);
        return mapper.toBouquetDtoList(bouquetRepository.findByFloristId(floristId));
    }

    /**
     * Создать букет на основе шаблона
     */
    public BouquetDto createFromTemplate(Long templateId, Long orderId, Long floristId) {
        log.info("Создание букета из шаблона: templateId={}, orderId={}", templateId, orderId);

        BouquetTemplate template = templateRepository.findById(templateId)
                .orElseThrow(() -> new EntityNotFoundException("Шаблон букета не найден: " + templateId));

        Bouquet bouquet = new Bouquet();
        bouquet.setName(template.getName());
        bouquet.setDescription(template.getDescription());
        bouquet.setTemplate(template);
        bouquet.setIsCustom(false);
        bouquet.setTotalPrice(template.getBasePrice());
        bouquet.setCostPrice(template.getCostPrice());
        bouquet.setOrderId(orderId);
        bouquet.setFloristId(floristId);
        bouquet.setStatus(BouquetStatus.PENDING);

        // Copy ingredients from template
        for (BouquetIngredient ingredient : template.getIngredients()) {
            BouquetItem item = new BouquetItem();
            item.setBouquet(bouquet);
            item.setMaterialId(ingredient.getMaterialId());
            item.setMaterialName(ingredient.getMaterialName());
            item.setIngredientType(ingredient.getIngredientType());
            item.setQuantity(ingredient.getQuantity());
            item.setUnitPrice(ingredient.getUnitPrice());
            item.setTotalPrice(ingredient.getTotalPrice());
            bouquet.getItems().add(item);
        }

        bouquet = bouquetRepository.save(bouquet);
        log.info("Букет создан с ID: {}", bouquet.getId());

        return mapper.toBouquetDto(bouquet);
    }

    /**
     * Создать кастомный букет
     */
    public BouquetDto createCustomBouquet(String name, String description, Long orderId, Long floristId) {
        log.info("Создание кастомного букета: {}", name);

        Bouquet bouquet = new Bouquet();
        bouquet.setName(name);
        bouquet.setDescription(description);
        bouquet.setIsCustom(true);
        bouquet.setOrderId(orderId);
        bouquet.setFloristId(floristId);
        bouquet.setStatus(BouquetStatus.PENDING);

        bouquet = bouquetRepository.save(bouquet);
        log.info("Кастомный букет создан с ID: {}", bouquet.getId());

        return mapper.toBouquetDto(bouquet);
    }

    /**
     * Обновить статус букета
     */
    public BouquetDto updateStatus(Long id, BouquetStatus newStatus) {
        log.info("Обновление статуса букета ID: {} на {}", id, newStatus);

        Bouquet bouquet = bouquetRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Букет не найден: " + id));

        bouquet.setStatus(newStatus);

        if (newStatus == BouquetStatus.ASSEMBLED) {
            bouquet.setAssembledAt(LocalDateTime.now());
        }

        bouquet = bouquetRepository.save(bouquet);
        return mapper.toBouquetDto(bouquet);
    }

    /**
     * Назначить флориста
     */
    public BouquetDto assignFlorist(Long id, Long floristId) {
        log.info("Назначение флориста {} на букет {}", floristId, id);

        Bouquet bouquet = bouquetRepository.findById(id)
                .orElseThrow(() -> new EntityNotFoundException("Букет не найден: " + id));

        bouquet.setFloristId(floristId);
        bouquet = bouquetRepository.save(bouquet);

        return mapper.toBouquetDto(bouquet);
    }

    public void deleteBouquet(Long id) {
        log.info("Удаление букета ID: {}", id);

        if (!bouquetRepository.existsById(id)) {
            throw new EntityNotFoundException("Букет не найден: " + id);
        }

        bouquetRepository.deleteById(id);
    }

    @Transactional(readOnly = true)
    public long countByStatus(BouquetStatus status) {
        return bouquetRepository.countByStatus(status);
    }

    @Transactional(readOnly = true)
    public long countAssembledByFlorist(Long floristId) {
        return bouquetRepository.countAssembledByFlorist(floristId);
    }
}

