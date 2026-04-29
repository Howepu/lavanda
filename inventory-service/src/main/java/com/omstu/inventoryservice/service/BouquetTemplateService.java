package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.BouquetTemplateDto;
import com.omstu.inventoryservice.exception.ResourceNotFoundException;
import com.omstu.inventoryservice.mapper.BouquetTemplateMapper;
import com.omstu.inventoryservice.model.BouquetTemplate;
import com.omstu.inventoryservice.repository.BouquetTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * @deprecated Логика управления шаблонами букетов перенесена в bouquet-service.
 * Данный сервис оставлен для обратной совместимости.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Service
@Profile("legacy-bouquet")
@RequiredArgsConstructor
public class BouquetTemplateService {

    private final BouquetTemplateRepository bouquetTemplateRepository;
    private final BouquetTemplateMapper bouquetTemplateMapper;

    @Transactional(readOnly = true)
    public List<BouquetTemplateDto> getAllBouquetTemplates() {
        return bouquetTemplateMapper.toDtoList(bouquetTemplateRepository.findAll());
    }

    @Transactional(readOnly = true)
    public Page<BouquetTemplateDto> getAllBouquetTemplates(Pageable pageable) {
        return bouquetTemplateRepository.findAll(pageable).map(bouquetTemplateMapper::toDto);
    }

    @Transactional(readOnly = true)
    public BouquetTemplateDto getBouquetTemplateById(Long id) {
        BouquetTemplate bouquetTemplate = bouquetTemplateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + id));
        return bouquetTemplateMapper.toDto(bouquetTemplate);
    }

    @Transactional(readOnly = true)
    public List<BouquetTemplateDto> searchBouquetTemplatesByName(String name) {
        return bouquetTemplateMapper.toDtoList(bouquetTemplateRepository.findByNameContainingIgnoreCase(name));
    }

    @Transactional(readOnly = true)
    public List<BouquetTemplateDto> getTopRatedTemplates(int limit) {
        return bouquetTemplateMapper.toDtoList(bouquetTemplateRepository
                .findTopRatedTemplates(PageRequest.of(0, limit)));
    }

    @Transactional
    public BouquetTemplateDto createBouquetTemplate(BouquetTemplateDto bouquetTemplateDto) {
        BouquetTemplate bouquetTemplate = bouquetTemplateMapper.toEntity(bouquetTemplateDto);
        BouquetTemplate savedTemplate = bouquetTemplateRepository.save(bouquetTemplate);
        return bouquetTemplateMapper.toDto(savedTemplate);
    }

    @Transactional
    public BouquetTemplateDto updateBouquetTemplate(Long id, BouquetTemplateDto bouquetTemplateDto) {
        BouquetTemplate bouquetTemplate = bouquetTemplateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + id));
        
        bouquetTemplateMapper.updateBouquetTemplateFromDto(bouquetTemplateDto, bouquetTemplate);
        BouquetTemplate updatedTemplate = bouquetTemplateRepository.save(bouquetTemplate);
        return bouquetTemplateMapper.toDto(updatedTemplate);
    }

    @Transactional
    public void deleteBouquetTemplate(Long id) {
        if (!bouquetTemplateRepository.existsById(id)) {
            throw new ResourceNotFoundException("Bouquet template not found with id: " + id);
        }
        bouquetTemplateRepository.deleteById(id);
    }

    @Transactional
    public BouquetTemplateDto updateTemplateRating(Long id, Double rating) {
        BouquetTemplate bouquetTemplate = bouquetTemplateRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + id));
        
        bouquetTemplate.setRating(rating);
        BouquetTemplate updatedTemplate = bouquetTemplateRepository.save(bouquetTemplate);
        return bouquetTemplateMapper.toDto(updatedTemplate);
    }
}
