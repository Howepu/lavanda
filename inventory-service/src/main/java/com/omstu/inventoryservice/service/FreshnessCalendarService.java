package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.BatchTrainingDataDto;
import com.omstu.inventoryservice.dto.DiscountPredictionRequest;
import com.omstu.inventoryservice.dto.DiscountPredictionResponse;
import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.dto.FreshnessStatsDto;
import com.omstu.inventoryservice.mapper.FreshnessCalendarMapper;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.model.Product;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.temporal.ChronoUnit;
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
    private final DiscountMlClient discountMlClient;

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getAllFreshness() {
        return freshnessMapper.toDtoList(freshnessRepository.findAllUnsoldOrderByExpiry());
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getByStatus(FreshnessStatus status) {
        return freshnessMapper.toDtoList(freshnessRepository.findByIsSoldFalseAndFreshnessStatus(status));
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getByFlowerId(Long flowerId) {
        return freshnessMapper.toDtoList(freshnessRepository.findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(flowerId));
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
        
        syncQuantityToProduct(saved.getFlowerId());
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

        syncQuantityToProduct(updated.getFlowerId());
        return freshnessMapper.toDto(updated);
    }

    @Transactional
    public void applyDiscount(Long id, Integer discountPercentage) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        entry.setDiscountPercentage(discountPercentage);
        freshnessRepository.save(entry);
        syncDiscountToProduct(entry.getFlowerId(), discountPercentage);
        
        log.info("Applied {}% discount to freshness entry id={}", discountPercentage, id);
    }

    @Transactional
    public void applyRecommendedDiscount(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        int recommendedDiscount = entry.calculateRecommendedDiscount();
        entry.setDiscountPercentage(recommendedDiscount);
        freshnessRepository.save(entry);
        syncDiscountToProduct(entry.getFlowerId(), recommendedDiscount);
        
        log.info("Applied recommended {}% discount to freshness entry id={}", recommendedDiscount, id);
    }

    /**
     * Применяет скидку, рассчитанную ML-моделью (LightGBM).
     * При недоступности ML-сервиса — fallback на правила.
     *
     * @return DiscountPredictionResponse с деталями или null если использован fallback
     */
    @Transactional
    public DiscountPredictionResponse applyMlRecommendedDiscount(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        DiscountPredictionRequest mlRequest = DiscountPredictionRequest.builder()
                .freshnessPercentage((double) entry.calculateFreshnessPercentage())
                .temperature(entry.getTemperatureCelsius() != null ? entry.getTemperatureCelsius().doubleValue() : null)
                .humidity(entry.getHumidityPercentage() != null ? entry.getHumidityPercentage().doubleValue() : null)
                .stockQuantity(entry.getQuantity())
                .daysRemaining((double) entry.getDaysRemaining())
                .flowerId(entry.getFlowerId())
                .flowerCategory(entry.getFlower() != null && entry.getFlower().getCategory() != null
                        ? entry.getFlower().getCategory().getName() : null)
                .build();

        Optional<DiscountPredictionResponse> mlResponse = discountMlClient.predictDiscount(mlRequest);

        if (mlResponse.isPresent()) {
            int mlDiscount = mlResponse.get().getOptimalDiscount();
            entry.setDiscountPercentage(mlDiscount);
            freshnessRepository.save(entry);
            syncDiscountToProduct(entry.getFlowerId(), mlDiscount);
            log.info("Applied ML discount {}% to freshness entry id={} (rule-based was {}%)",
                    mlDiscount, id, mlResponse.get().getRuleBasedDiscount());
            return mlResponse.get();
        }

        // Fallback на правила
        int ruleDiscount = entry.calculateRecommendedDiscount();
        entry.setDiscountPercentage(ruleDiscount);
        freshnessRepository.save(entry);
        syncDiscountToProduct(entry.getFlowerId(), ruleDiscount);
        log.info("ML unavailable, applied rule-based {}% discount to freshness entry id={}", ruleDiscount, id);
        return null;
    }

    @Transactional
    public void markAsSold(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        entry.setIsSold(true);
        entry.setSoldDate(LocalDate.now());
        freshnessRepository.save(entry);
        
        syncQuantityToProduct(entry.getFlowerId());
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
        
        syncQuantityToProduct(entry.getFlowerId());
        log.warn("Write-off freshness entry: id={}, reason={}", id, reason);
    }

    @Transactional
    public void delete(Long id) {
        Long flowerId = freshnessRepository.findById(id)
            .map(FreshnessCalendar::getFlowerId)
            .orElse(null);
        freshnessRepository.deleteById(id);
        log.info("Deleted freshness calendar entry: id={}", id);
        syncQuantityToProduct(flowerId);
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
                Product flower = item.getFlower();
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
                Product flower = item.getFlower();
                if (flower != null && flower.getPrice() != null) {
                    return flower.getPrice().multiply(BigDecimal.valueOf(item.getQuantity()));
                }
                return BigDecimal.ZERO;
            })
            .reduce(BigDecimal.ZERO, BigDecimal::add);
        stats.setTotalInventoryValue(totalValue);

        return stats;
    }

    /**
     * Возвращает обучающие данные для ML-модели из завершённых партий.
     * Каждая запись — факт: «партия с параметрами X при скидке Y → продана / не продана».
     */
    @Transactional(readOnly = true)
    public List<BatchTrainingDataDto> getTrainingData() {
        List<FreshnessCalendar> completed = freshnessRepository.findCompletedBatches(LocalDate.now());
        log.info("Found {} completed batches for ML training data", completed.size());

        return completed.stream().map(entry -> {
            // Дата закрытия: soldDate (если продано) или expiryDate (если истекло)
            LocalDate closedDate = entry.getIsSold() != null && entry.getIsSold()
                    ? (entry.getSoldDate() != null ? entry.getSoldDate() : LocalDate.now())
                    : entry.getExpiryDate();

            // Рассчитываем свежесть на момент закрытия
            long totalDays = ChronoUnit.DAYS.between(entry.getDeliveryDate(), entry.getExpiryDate());
            long daysRemainingAtClose = ChronoUnit.DAYS.between(closedDate, entry.getExpiryDate());
            double freshnessPct = totalDays > 0
                    ? Math.max(0, Math.min(100, (double) daysRemainingAtClose / totalDays * 100))
                    : 0;

            // Категория цветка
            String category = null;
            if (entry.getFlower() != null && entry.getFlower().getCategory() != null) {
                category = entry.getFlower().getCategory().getName();
            }

            return BatchTrainingDataDto.builder()
                    .freshnessPercentage(Math.round(freshnessPct * 10.0) / 10.0)
                    .temperature(entry.getTemperatureCelsius() != null ? entry.getTemperatureCelsius().doubleValue() : null)
                    .humidity(entry.getHumidityPercentage() != null ? entry.getHumidityPercentage().doubleValue() : null)
                    .stockQuantity(entry.getQuantity())
                    .daysRemaining(Math.max(0, (double) daysRemainingAtClose))
                    .discountApplied(entry.getDiscountPercentage() != null ? entry.getDiscountPercentage() : 0)
                    .dayOfWeek(closedDate.getDayOfWeek().getValue() - 1) // 0=пн
                    .month(closedDate.getMonthValue())
                    .sold(entry.getIsSold() != null && entry.getIsSold()
                            && (entry.getNotes() == null || !entry.getNotes().contains("Списано")))
                    .flowerCategory(category)
                    .flowerId(entry.getFlowerId())
                    .closedDate(closedDate)
                    .build();
        }).toList();
    }

    /**
     * Синхронизирует quantity продукта с суммой непроданных партий.
     */
    private void syncQuantityToProduct(Long flowerId) {
        if (flowerId == null) return;
        int totalQty = freshnessRepository.sumQuantityByFlowerIdAndIsSoldFalse(flowerId);
        floristicProductRepository.findById(flowerId).ifPresent(product -> {
            product.setQuantity(totalQty);
            floristicProductRepository.save(product);
            log.info("Synced quantity {} to FloristicProduct id={}", totalQty, flowerId);
        });
    }

    /**
     * Синхронизирует скидку с партии на сам продукт FloristicProduct.discountPercent
     */
    private void syncDiscountToProduct(Long flowerId, int discountPercent) {
        if (flowerId == null) return;
        floristicProductRepository.findById(flowerId).ifPresent(product -> {
            product.setDiscountPercent(discountPercent);
            floristicProductRepository.save(product);
            log.info("Synced discount {}% to FloristicProduct id={}", discountPercent, flowerId);
        });
    }

    private int countByStatus(List<FreshnessCalendar> items, FreshnessStatus status) {
        return items.stream()
            .filter(item -> item.getFreshnessStatus() == status)
            .mapToInt(FreshnessCalendar::getQuantity)
            .sum();
    }
}
