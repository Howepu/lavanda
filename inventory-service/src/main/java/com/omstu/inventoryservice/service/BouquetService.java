package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.BouquetDto;
import com.omstu.inventoryservice.exception.ResourceNotFoundException;
import com.omstu.inventoryservice.mapper.BouquetMapper;
import com.omstu.inventoryservice.model.Bouquet;
import com.omstu.inventoryservice.model.BouquetTemplate;
import com.omstu.inventoryservice.repository.BouquetRepository;
import com.omstu.inventoryservice.repository.BouquetTemplateRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * @deprecated Логика управления букетами перенесена в bouquet-service.
 * Данный сервис оставлен для обратной совместимости.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Service
@Profile("legacy-bouquet")
@RequiredArgsConstructor
public class BouquetService {

    private final BouquetRepository bouquetRepository;
    private final BouquetTemplateRepository bouquetTemplateRepository;
    private final BouquetMapper bouquetMapper;

    @Transactional(readOnly = true)
    public List<BouquetDto> getAllBouquets() {
        return bouquetMapper.toDtoList(bouquetRepository.findAll());
    }

    @Transactional(readOnly = true)
    public Page<BouquetDto> getAllBouquets(Pageable pageable) {
        return bouquetRepository.findAll(pageable).map(bouquetMapper::toDto);
    }

    @Transactional(readOnly = true)
    public BouquetDto getBouquetById(Long id) {
        Bouquet bouquet = bouquetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet not found with id: " + id));
        return bouquetMapper.toDto(bouquet);
    }

    @Transactional(readOnly = true)
    public List<BouquetDto> getBouquetsByTemplate(Long templateId) {
        BouquetTemplate template = bouquetTemplateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + templateId));
        return bouquetMapper.toDtoList(bouquetRepository.findByTemplate(template));
    }

    @Transactional(readOnly = true)
    public Page<BouquetDto> getBouquetsByTemplate(Long templateId, Pageable pageable) {
        BouquetTemplate template = bouquetTemplateRepository.findById(templateId)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + templateId));
        return bouquetRepository.findByTemplate(template, pageable).map(bouquetMapper::toDto);
    }

    @Transactional(readOnly = true)
    public List<BouquetDto> getCustomBouquets() {
        return bouquetMapper.toDtoList(bouquetRepository.findByIsCustomTrue());
    }

    @Transactional(readOnly = true)
    public Page<BouquetDto> getCustomBouquets(Pageable pageable) {
        return bouquetRepository.findByIsCustomTrue(pageable).map(bouquetMapper::toDto);
    }

    @Transactional(readOnly = true)
    public List<BouquetDto> getBouquetsByDateRange(LocalDateTime start, LocalDateTime end) {
        return bouquetMapper.toDtoList(bouquetRepository.findByCreatedAtBetween(start, end));
    }

    @Transactional(readOnly = true)
    public Page<BouquetDto> getBouquetsByPriceRange(BigDecimal minPrice, BigDecimal maxPrice, Pageable pageable) {
        return bouquetRepository.findByTotalPriceBetween(minPrice, maxPrice, pageable).map(bouquetMapper::toDto);
    }

    @Transactional
    public BouquetDto createBouquet(BouquetDto bouquetDto) {
        // If template ID is provided, verify that it exists
        if (bouquetDto.getTemplateId() != null) {
            bouquetTemplateRepository.findById(bouquetDto.getTemplateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + bouquetDto.getTemplateId()));
        }
        
        Bouquet bouquet = bouquetMapper.toEntity(bouquetDto);
        
        // Set creation date if not provided
        if (bouquet.getCreatedAt() == null) {
            bouquet.setCreatedAt(LocalDateTime.now());
        }

        Bouquet savedBouquet = bouquetRepository.save(bouquet);
        return bouquetMapper.toDto(savedBouquet);
    }

    @Transactional
    public BouquetDto updateBouquet(Long id, BouquetDto bouquetDto) {
        Bouquet bouquet = bouquetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet not found with id: " + id));

        // If template ID is changing, verify that the new template exists
        if (bouquetDto.getTemplateId() != null && 
            (bouquet.getTemplate() == null || !bouquetDto.getTemplateId().equals(bouquet.getTemplate().getId()))) {
            bouquetTemplateRepository.findById(bouquetDto.getTemplateId())
                    .orElseThrow(() -> new ResourceNotFoundException("Bouquet template not found with id: " + bouquetDto.getTemplateId()));
        }

        bouquetMapper.updateBouquetFromDto(bouquetDto, bouquet);
        Bouquet updatedBouquet = bouquetRepository.save(bouquet);
        return bouquetMapper.toDto(updatedBouquet);
    }

    @Transactional
    public void deleteBouquet(Long id) {
        if (!bouquetRepository.existsById(id)) {
            throw new ResourceNotFoundException("Bouquet not found with id: " + id);
        }
        bouquetRepository.deleteById(id);
    }

    @Transactional
    public BouquetDto updateBouquetPrice(Long id, BigDecimal totalPrice) {
        Bouquet bouquet = bouquetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Bouquet not found with id: " + id));
        
        bouquet.setTotalPrice(totalPrice);
        Bouquet updatedBouquet = bouquetRepository.save(bouquet);
        return bouquetMapper.toDto(updatedBouquet);
    }
}
