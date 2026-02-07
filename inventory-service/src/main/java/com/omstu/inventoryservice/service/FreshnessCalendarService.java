package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.dto.FreshnessStatsDto;
import com.omstu.inventoryservice.mapper.FreshnessCalendarMapper;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;

@Slf4j
@Service
@RequiredArgsConstructor
public class FreshnessCalendarService {

    private final FreshnessCalendarRepository freshnessRepository;
    private final FloristicProductRepository floristicProductRepository;
    private final FreshnessCalendarMapper freshnessMapper;

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getAllFreshness() {
        return freshnessMapper.toDtoList(freshnessRepository.findAllUnsoldOrderByExpiry());
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getByStatus(FreshnessStatus status) {
        return freshnessMapper.toDtoList(freshnessRepository.findByIsSoldFalseAndFreshnessStatus(status));
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getExpiringSoon(int days) {
        LocalDate startDate = LocalDate.now();
        LocalDate endDate = LocalDate.now().plusDays(days);
        return freshnessMapper.toDtoList(freshnessRepository.findExpiringSoon(startDate, endDate));
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getCriticalAndExpired() {
        List<FreshnessStatus> criticalStatuses = Arrays.asList(
            FreshnessStatus.CRITICAL,
            FreshnessStatus.EXPIRED,
            FreshnessStatus.POOR
        );
        return freshnessMapper.toDtoList(freshnessRepository.findByStatusIn(criticalStatuses));
    }

    @Transactional(readOnly = true)
    public Optional<FreshnessCalendarDto> getById(Long id) {
        return freshnessRepository.findById(id).map(freshnessMapper::toDto);
    }

    @Transactional
    public FreshnessCalendarDto create(FreshnessCalendarDto dto) {
        FreshnessCalendar entity = freshnessMapper.toEntity(dto);
        entity.updateFreshnessStatus();
        
        FreshnessCalendar saved = freshnessRepository.save(entity);
        log.info("Created freshness calendar entry: batch={}, flowerId={}", saved.getBatchNumber(), saved.getFlowerId());
        
        return freshnessMapper.toDto(saved);
    }

    @Transactional
    public FreshnessCalendarDto update(Long id, FreshnessCalendarDto dto) {
        FreshnessCalendar existing = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        existing.setQuantity(dto.getQuantity());
        existing.setStorageConditions(dto.getStorageConditions());
        existing.setTemperatureCelsius(dto.getTemperatureCelsius());
        existing.setHumidityPercentage(dto.getHumidityPercentage());
        existing.setDiscountPercentage(dto.getDiscountPercentage());
        existing.setNotes(dto.getNotes());
        existing.updateFreshnessStatus();

        FreshnessCalendar updated = freshnessRepository.save(existing);
        log.info("Updated freshness calendar entry: id={}", id);

        return freshnessMapper.toDto(updated);
    }

    @Transactional
    public void applyDiscount(Long id, Integer discountPercentage) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        entry.setDiscountPercentage(discountPercentage);
        freshnessRepository.save(entry);
        
        log.info("Applied {}% discount to freshness entry id={}", discountPercentage, id);
    }

    @Transactional
    public void applyRecommendedDiscount(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        int recommendedDiscount = entry.calculateRecommendedDiscount();
        entry.setDiscountPercentage(recommendedDiscount);
        freshnessRepository.save(entry);
        
        log.info("Applied recommended {}% discount to freshness entry id={}", recommendedDiscount, id);
    }

    @Transactional
    public void markAsSold(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        entry.setIsSold(true);
        entry.setSoldDate(LocalDate.now());
        freshnessRepository.save(entry);
        
        log.info("Marked freshness entry as sold: id={}", id);
    }

    @Transactional
    public void writeOff(Long id, String reason) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        entry.setIsSold(true);
        entry.setSoldDate(LocalDate.now());
        entry.setNotes((entry.getNotes() != null ? entry.getNotes() + "; " : "") + "Списано: " + reason);
        freshnessRepository.save(entry);
        
        log.warn("Write-off freshness entry: id={}, reason={}", id, reason);
    }

    @Transactional
    public void delete(Long id) {
        freshnessRepository.deleteById(id);
        log.info("Deleted freshness calendar entry: id={}", id);
    }

    /**
     * Обновляет статусы свежести для всех несproданных товаров
     */
    @Transactional
    public int updateAllFreshnessStatuses() {
        List<FreshnessCalendar> unsoldItems = freshnessRepository.findByIsSoldFalse();
        int updated = 0;

        for (FreshnessCalendar item : unsoldItems) {
            FreshnessStatus oldStatus = item.getFreshnessStatus();
            item.updateFreshnessStatus();
            
            if (oldStatus != item.getFreshnessStatus()) {
                updated++;
                log.debug("Updated freshness status for id={}: {} -> {}", 
                    item.getId(), oldStatus, item.getFreshnessStatus());
            }
        }

        if (updated > 0) {
            freshnessRepository.saveAll(unsoldItems);
            log.info("Updated freshness statuses for {} items", updated);
        }

        return updated;
    }

    @Transactional(readOnly = true)
    public FreshnessStatsDto getStatistics() {
        List<FreshnessCalendar> unsoldItems = freshnessRepository.findByIsSoldFalse();

        FreshnessStatsDto stats = new FreshnessStatsDto();
        stats.setTotalItems(unsoldItems.stream().mapToInt(FreshnessCalendar::getQuantity).sum());
        
        stats.setFreshItems(countByStatus(unsoldItems, FreshnessStatus.FRESH));
        stats.setGoodItems(countByStatus(unsoldItems, FreshnessStatus.GOOD));
        stats.setWarningItems(countByStatus(unsoldItems, FreshnessStatus.FAIR) + 
                              countByStatus(unsoldItems, FreshnessStatus.POOR));
        stats.setCriticalItems(countByStatus(unsoldItems, FreshnessStatus.CRITICAL));
        stats.setExpiredItems(countByStatus(unsoldItems, FreshnessStatus.EXPIRED));

        // Товары, требующие немедленной продажи (в ближайшие 3 дня)
        LocalDate threeDaysLater = LocalDate.now().plusDays(3);
        long expiringSoon = unsoldItems.stream()
            .filter(item -> item.getExpiryDate().isBefore(threeDaysLater) || item.getExpiryDate().isEqual(threeDaysLater))
            .mapToInt(FreshnessCalendar::getQuantity)
            .sum();
        stats.setItemsExpiringSoon((int) expiringSoon);

        // Товары, требующие скидки
        long needingDiscount = unsoldItems.stream()
            .filter(item -> item.calculateRecommendedDiscount() > 0)
            .mapToInt(FreshnessCalendar::getQuantity)
            .sum();
        stats.setItemsRequiringDiscount((int) needingDiscount);

        // Потенциальные потери (просроченные товары)
        BigDecimal potentialLoss = unsoldItems.stream()
            .filter(item -> item.getFreshnessStatus() == FreshnessStatus.EXPIRED)
            .map(item -> {
                FloristicProduct flower = item.getFlower();
                if (flower != null && flower.getPrice() != null) {
                    return flower.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
                }
                return BigDecimal.ZERO;
            })
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        stats.setPotentialLoss(potentialLoss);

        // Общая стоимость инвентаря
        BigDecimal totalValue = unsoldItems.stream()
            .map(item -> {
                FloristicProduct flower = item.getFlower();
                if (flower != null && flower.getPrice() != null) {
                    return flower.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
                }
                return BigDecimal.ZERO;
            })
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        stats.setTotalInventoryValue(totalValue);

        return stats;
    }

    private int countByStatus(List<FreshnessCalendar> items, FreshnessStatus status) {
        return items.stream()
            .filter(item -> item.getFreshnessStatus() == status)
            .mapToInt(FreshnessCalendar::getQuantity)
            .sum();
    }
}
