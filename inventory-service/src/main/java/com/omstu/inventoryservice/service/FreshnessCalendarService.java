package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.BatchTrainingDataDto;
import com.omstu.inventoryservice.dto.DiscountPredictionRequest;
import com.omstu.inventoryservice.dto.DiscountPredictionResponse;
import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.dto.FreshnessBatchOperationRequestDto;
import com.omstu.inventoryservice.dto.FreshnessStatsDto;
import com.omstu.inventoryservice.dto.FreshnessTraceDto;
import com.omstu.inventoryservice.mapper.FreshnessCalendarMapper;
import com.omstu.inventoryservice.model.BatchLifecycleStatus;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.model.Product;
import com.omstu.inventoryservice.model.ProductStatus;
import com.omstu.inventoryservice.model.FreshnessReservation;
import com.omstu.inventoryservice.event.InventoryEventPublisher;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import com.omstu.inventoryservice.repository.FreshnessReservationRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.jdbc.core.BatchPreparedStatementSetter;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.PreparedStatement;
import java.sql.SQLException;
import java.sql.Timestamp;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.Arrays;
import java.util.ArrayList;
import java.util.Collection;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.Objects;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
public class FreshnessCalendarService {

    private final FreshnessCalendarRepository freshnessRepository;
    private final FloristicProductRepository floristicProductRepository;
    private final FreshnessCalendarMapper freshnessMapper;
    private final DiscountMlClient discountMlClient;
    private final InventoryEventPublisher inventoryEventPublisher;
    private final FreshnessReservationRepository freshnessReservationRepository;
    private final JdbcTemplate jdbcTemplate;

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getAllFreshness() {
        return freshnessMapper.toDtoList(freshnessRepository.findAllUnsoldOrderByExpiry());
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getByStatus(FreshnessStatus status) {
        return freshnessMapper.toDtoList(freshnessRepository.findByIsSoldFalseAndFreshnessStatus(status));
    }

    @Transactional(readOnly = true)
    public List<FreshnessCalendarDto> getByLifecycleStatus(BatchLifecycleStatus status) {
        return freshnessMapper.toDtoList(freshnessRepository.findByLifecycleStatus(status));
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

    /**
     * Поиск партии по штрихкоду/QR-идентификатору batch_number
     * (например, «FC-CUR-20260405-042»).
     */
    @Transactional(readOnly = true)
    public Optional<FreshnessCalendarDto> getByBatchNumber(String batchNumber) {
        return freshnessRepository.findByBatchNumber(batchNumber).map(freshnessMapper::toDto);
    }

    @Transactional(readOnly = true)
    public FreshnessTraceDto getTrace(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        List<String> events = new ArrayList<>();
        if (entry.getNotes() != null && !entry.getNotes().isBlank()) {
            Arrays.stream(entry.getNotes().split(";"))
                    .map(String::trim)
                    .filter(note -> !note.isBlank())
                    .forEach(events::add);
        }

        if (entry.getReceivedQuantity() != null && entry.getReceivedQuantity() > 0) {
            events.add("Поступило: " + entry.getReceivedQuantity());
        }
        if (entry.getConsumedQuantity() != null && entry.getConsumedQuantity() > 0) {
            events.add("Потреблено: " + entry.getConsumedQuantity());
        }
        if (entry.getWrittenOffQuantity() != null && entry.getWrittenOffQuantity() > 0) {
            events.add("Списано: " + entry.getWrittenOffQuantity());
        }
        if (entry.getReservedQuantity() != null && entry.getReservedQuantity() > 0) {
            events.add("Зарезервировано: " + entry.getReservedQuantity());
        }

        freshnessReservationRepository.findByFreshnessIdOrderByReservedAtAsc(id).forEach(reservation ->
                events.add(formatReservationEvent(reservation)));

        return new FreshnessTraceDto(
                entry.getId(),
                entry.getFlowerId(),
                entry.getFlower() != null ? entry.getFlower().getName() : null,
                entry.getBatchNumber(),
                extractSourceReference(entry.getNotes()),
                entry.getQuantity(),
                entry.getReceivedQuantity(),
                entry.getConsumedQuantity(),
                entry.getWrittenOffQuantity(),
                entry.getReservedQuantity(),
                entry.getAvailableQuantity(),
                entry.getFreshnessStatus(),
                entry.getLifecycleStatus(),
                entry.getDeliveryDate(),
                entry.getExpiryDate(),
                entry.getSoldDate(),
                entry.getClosedAt(),
                entry.getClosureReason(),
                buildLabelValue(entry),
                buildLabelValue(entry),
                events
        );
    }

    @Transactional
    public FreshnessCalendarDto create(FreshnessCalendarDto dto) {
        FreshnessCalendar entity = freshnessMapper.toEntity(dto);
        entity.updateFreshnessStatus();
        
        FreshnessCalendar saved = freshnessRepository.save(entity);
        log.info("Created freshness calendar entry: batch={}, flowerId={}", saved.getBatchNumber(), saved.getFlowerId());
        
        refreshProductState(saved.getFlowerId());
        publishFreshnessAlert(saved, null);
        return freshnessMapper.toDto(saved);
    }

    /**
     * Массово импортирует исторические записи для ML-обучения.
     * Сохраняет значения как есть, без пересчёта свежести по текущей дате.
     */
    @Transactional
    public Map<String, Object> importHistoricalEntries(List<FreshnessCalendarDto> entries) {
        if (entries == null || entries.isEmpty()) {
            throw new IllegalArgumentException("Historical entries list must not be empty");
        }

        List<String> batchNumbers = entries.stream()
                .map(FreshnessCalendarDto::getBatchNumber)
                .filter(Objects::nonNull)
                .toList();

        Set<String> existingBatchNumbers = freshnessRepository.findByBatchNumberIn(batchNumbers).stream()
                .map(FreshnessCalendar::getBatchNumber)
                .collect(Collectors.toSet());

        List<FreshnessCalendarDto> newEntries = entries.stream()
                .filter(entry -> entry.getBatchNumber() != null && !existingBatchNumbers.contains(entry.getBatchNumber()))
                .toList();

        if (newEntries.isEmpty()) {
            return Map.of(
                    "imported", 0,
                    "skipped", entries.size(),
                    "message", "All batches already exist"
            );
        }

        String sql = "INSERT INTO freshness_calendar (" +
                "flower_id, batch_number, quantity, received_quantity, consumed_quantity, written_off_quantity, reserved_quantity, " +
                "delivery_date, expiry_date, freshness_status, lifecycle_status, storage_conditions, temperature_celsius, humidity_percentage, " +
                "discount_percentage, is_sold, sold_date, closed_at, closure_reason, notes, created_at, updated_at) " +
                "VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)";

        int[] updated = jdbcTemplate.batchUpdate(sql, new BatchPreparedStatementSetter() {
            @Override
            public void setValues(PreparedStatement ps, int index) throws SQLException {
                FreshnessCalendarDto entry = newEntries.get(index);

                FreshnessStatus freshnessStatus = resolveHistoricalFreshnessStatus(entry);
                BatchLifecycleStatus lifecycleStatus = resolveHistoricalLifecycleStatus(entry, freshnessStatus);
                Integer receivedQuantity = entry.getReceivedQuantity() != null ? entry.getReceivedQuantity() : entry.getQuantity();
                Integer consumedQuantity = entry.getConsumedQuantity() != null ? entry.getConsumedQuantity() : 0;
                Integer writtenOffQuantity = entry.getWrittenOffQuantity() != null ? entry.getWrittenOffQuantity() : 0;
                Integer reservedQuantity = entry.getReservedQuantity() != null ? entry.getReservedQuantity() : 0;
                LocalDateTime createdAt = entry.getCreatedAt() != null ? entry.getCreatedAt() : LocalDateTime.now();
                LocalDateTime updatedAt = entry.getUpdatedAt() != null ? entry.getUpdatedAt() : createdAt;
                LocalDateTime closedAt = entry.getClosedAt() != null
                        ? entry.getClosedAt()
                        : (entry.getSoldDate() != null ? entry.getSoldDate().atStartOfDay() : null);

                ps.setObject(1, entry.getFlowerId());
                ps.setString(2, entry.getBatchNumber());
                ps.setObject(3, entry.getQuantity());
                ps.setObject(4, receivedQuantity);
                ps.setObject(5, consumedQuantity);
                ps.setObject(6, writtenOffQuantity);
                ps.setObject(7, reservedQuantity);
                ps.setObject(8, entry.getDeliveryDate());
                ps.setObject(9, entry.getExpiryDate());
                ps.setString(10, freshnessStatus.name());
                ps.setString(11, lifecycleStatus.name());
                ps.setString(12, entry.getStorageConditions());
                ps.setObject(13, entry.getTemperatureCelsius());
                ps.setObject(14, entry.getHumidityPercentage());
                ps.setObject(15, entry.getDiscountPercentage() != null ? entry.getDiscountPercentage() : 0);
                ps.setObject(16, Boolean.TRUE.equals(entry.getIsSold()));
                ps.setObject(17, entry.getSoldDate());
                ps.setObject(18, closedAt != null ? Timestamp.valueOf(closedAt) : null);
                ps.setString(19, entry.getClosureReason());
                ps.setString(20, entry.getNotes());
                ps.setObject(21, Timestamp.valueOf(createdAt));
                ps.setObject(22, Timestamp.valueOf(updatedAt));
            }

            @Override
            public int getBatchSize() {
                return newEntries.size();
            }
        });

        Set<Long> affectedFlowerIds = newEntries.stream()
                .map(FreshnessCalendarDto::getFlowerId)
                .filter(Objects::nonNull)
                .collect(Collectors.toSet());
        affectedFlowerIds.forEach(this::refreshProductState);

        int imported = updated.length;
        int skipped = entries.size() - imported;
        log.info("Imported historical freshness data: imported={}, skipped={}", imported, skipped);

        return Map.of(
                "imported", imported,
                "skipped", skipped,
                "duplicates", existingBatchNumbers.size()
        );
    }

    private FreshnessStatus resolveHistoricalFreshnessStatus(FreshnessCalendarDto entry) {
        if (entry.getFreshnessStatus() != null) {
            return entry.getFreshnessStatus();
        }

        if (entry.getExpiryDate() != null && entry.getExpiryDate().isBefore(LocalDate.now())) {
            return FreshnessStatus.EXPIRED;
        }

        return FreshnessStatus.FRESH;
    }

    private BatchLifecycleStatus resolveHistoricalLifecycleStatus(
            FreshnessCalendarDto entry,
            FreshnessStatus freshnessStatus
    ) {
        if (entry.getLifecycleStatus() != null) {
            return entry.getLifecycleStatus();
        }

        if (Boolean.TRUE.equals(entry.getIsSold())) {
            if ((entry.getClosureReason() != null && entry.getClosureReason().toLowerCase().contains("спис"))
                    || (entry.getNotes() != null && entry.getNotes().toLowerCase().contains("спис"))) {
                return BatchLifecycleStatus.WRITTEN_OFF;
            }
            return BatchLifecycleStatus.CONSUMED;
        }

        if (freshnessStatus == FreshnessStatus.EXPIRED) {
            return BatchLifecycleStatus.EXPIRED;
        }

        return BatchLifecycleStatus.RECEIVED;
    }

    @Transactional
    public FreshnessCalendarDto update(Long id, FreshnessCalendarDto dto) {
        FreshnessCalendar existing = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        FreshnessStatus previousStatus = existing.getFreshnessStatus();

        int reservedQuantity = Optional.ofNullable(existing.getReservedQuantity()).orElse(0);
        if (dto.getQuantity() != null && dto.getQuantity() < reservedQuantity) {
            throw new IllegalArgumentException("Quantity cannot be less than reserved quantity");
        }

        existing.setQuantity(dto.getQuantity());
        existing.setStorageConditions(dto.getStorageConditions());
        existing.setTemperatureCelsius(dto.getTemperatureCelsius());
        existing.setHumidityPercentage(dto.getHumidityPercentage());
        existing.setDiscountPercentage(dto.getDiscountPercentage());
        existing.setNotes(dto.getNotes());
        existing.updateFreshnessStatus();

        FreshnessCalendar updated = freshnessRepository.save(existing);
        log.info("Updated freshness calendar entry: id={}", id);

        refreshProductState(updated.getFlowerId());
        publishFreshnessAlert(updated, previousStatus);
        return freshnessMapper.toDto(updated);
    }

    @Transactional
    public void applyDiscount(Long id, Integer discountPercentage) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        FreshnessStatus previousStatus = entry.getFreshnessStatus();

        entry.setDiscountPercentage(discountPercentage);
        freshnessRepository.save(entry);
        refreshProductState(entry.getFlowerId());
        publishFreshnessAlert(entry, previousStatus);
        
        log.info("Applied {}% discount to freshness entry id={}", discountPercentage, id);
    }

    @Transactional
    public void applyRecommendedDiscount(Long id) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        FreshnessStatus previousStatus = entry.getFreshnessStatus();

        int recommendedDiscount = entry.calculateRecommendedDiscount();
        entry.setDiscountPercentage(recommendedDiscount);
        freshnessRepository.save(entry);
        refreshProductState(entry.getFlowerId());
        publishFreshnessAlert(entry, previousStatus);
        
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

        FreshnessStatus previousStatus = entry.getFreshnessStatus();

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
            refreshProductState(entry.getFlowerId());
            publishFreshnessAlert(entry, previousStatus);
            log.info("Applied ML discount {}% to freshness entry id={} (rule-based was {}%)",
                    mlDiscount, id, mlResponse.get().getRuleBasedDiscount());
            return mlResponse.get();
        }

        // Fallback на правила
        int ruleDiscount = entry.calculateRecommendedDiscount();
        entry.setDiscountPercentage(ruleDiscount);
        freshnessRepository.save(entry);
        refreshProductState(entry.getFlowerId());
        publishFreshnessAlert(entry, previousStatus);
        log.info("ML unavailable, applied rule-based {}% discount to freshness entry id={}", ruleDiscount, id);
        return null;
    }

    @Transactional
    public void markAsSold(Long id) {
        consume(id, null, "Продано");
        log.info("Marked freshness entry as sold: id={}", id);
    }

    @Transactional
    public void writeOff(Long id, String reason) {
        writeOff(id, null, reason);
    }

    @Transactional
    public FreshnessCalendarDto consume(Long id, FreshnessBatchOperationRequestDto request) {
        return consume(id,
                request != null ? request.getQuantity() : null,
                request != null ? request.getReason() : null);
    }

    @Transactional
    public FreshnessCalendarDto consume(Long id, Integer quantity, String reason) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        FreshnessStatus previousStatus = entry.getFreshnessStatus();

        int requestedQuantity = resolveQuantity(entry, quantity);
        entry.consumeQuantity(requestedQuantity, reason);
        freshnessRepository.save(entry);
        
        refreshProductState(entry.getFlowerId());
        publishFreshnessAlert(entry, previousStatus);
        log.info("Consumed freshness entry: id={}, quantity={}, reason={}", id, requestedQuantity, reason);
        return freshnessMapper.toDto(entry);
    }

    @Transactional
    public FreshnessCalendarDto writeOff(Long id, FreshnessBatchOperationRequestDto request) {
        return writeOff(id,
                request != null ? request.getQuantity() : null,
                request != null ? request.getReason() : null);
    }

    @Transactional
    public FreshnessCalendarDto writeOff(Long id, Integer quantity, String reason) {
        FreshnessCalendar entry = freshnessRepository.findById(id)
            .orElseThrow(() -> new RuntimeException("Freshness calendar entry not found: " + id));

        FreshnessStatus previousStatus = entry.getFreshnessStatus();

        int requestedQuantity = resolveQuantity(entry, quantity);
        String resolvedReason = (reason == null || reason.isBlank()) ? "Истек срок годности" : reason;
        entry.writeOffQuantity(requestedQuantity, resolvedReason);
        freshnessRepository.save(entry);
        
        refreshProductState(entry.getFlowerId());
        publishFreshnessAlert(entry, previousStatus);
        log.warn("Write-off freshness entry: id={}, quantity={}, reason={}", id, requestedQuantity, resolvedReason);
        return freshnessMapper.toDto(entry);
    }

    @Transactional
    public void delete(Long id) {
        Long flowerId = freshnessRepository.findById(id)
            .map(FreshnessCalendar::getFlowerId)
            .orElse(null);
        freshnessRepository.deleteById(id);
        log.info("Deleted freshness calendar entry: id={}", id);
        refreshProductState(flowerId);
    }

    /**
     * Обновляет статусы свежести для всех несproданных товаров
     */
    @Transactional
    public int updateAllFreshnessStatuses() {
        List<FreshnessCalendar> unsoldItems = freshnessRepository.findByIsSoldFalse();
        int updated = 0;
        Set<Long> affectedFlowerIds = new HashSet<>();
        Map<Long, FreshnessStatus> previousStatuses = new HashMap<>();

        for (FreshnessCalendar item : unsoldItems) {
            FreshnessStatus oldStatus = item.getFreshnessStatus();
            item.updateFreshnessStatus();
            
            if (oldStatus != item.getFreshnessStatus()) {
                updated++;
                log.debug("Updated freshness status for id={}: {} -> {}", 
                    item.getId(), oldStatus, item.getFreshnessStatus());
                previousStatuses.put(item.getId(), oldStatus);
            }

            if (item.getFlowerId() != null) {
                affectedFlowerIds.add(item.getFlowerId());
            }
        }

        if (!unsoldItems.isEmpty()) {
            freshnessRepository.saveAll(unsoldItems);
        }

        affectedFlowerIds.forEach(this::refreshProductState);

        unsoldItems.stream()
            .filter(item -> previousStatuses.containsKey(item.getId()))
            .forEach(item -> publishFreshnessAlert(item, previousStatuses.get(item.getId())));

        if (updated > 0) {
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
            LocalDate closedDate = entry.getClosedAt() != null
                    ? entry.getClosedAt().toLocalDate()
                    : entry.getIsSold() != null && entry.getIsSold()
                        ? (entry.getSoldDate() != null ? entry.getSoldDate() : LocalDate.now())
                        : entry.getExpiryDate();

            // Рассчитываем свежесть на момент закрытия
            long totalDays = ChronoUnit.DAYS.between(entry.getDeliveryDate(), entry.getExpiryDate());
            long daysRemainingAtClose = ChronoUnit.DAYS.between(closedDate, entry.getExpiryDate());
            double freshnessPct = totalDays > 0
                    ? Math.max(0, Math.min(100, (double) daysRemainingAtClose / totalDays * 100))
                    : 0;

            // Реальное название цветка и его категория
            String flowerName = null;
            String category = null;
            if (entry.getFlower() != null) {
                flowerName = entry.getFlower().getName();
            }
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
                        .flowerName(flowerName)
                    .flowerCategory(category)
                    .flowerId(entry.getFlowerId())
                    .closedDate(closedDate)
                    .build();
        }).toList();
    }

    /**
     * Синхронизирует остатки и скидку флористического продукта с активными партиями.
     */
    @Transactional
    public void refreshProductState(Long flowerId) {
        if (flowerId == null) return;
        refreshProductQuantity(flowerId);
        refreshProductDiscount(flowerId);
    }

    private void refreshProductQuantity(Long flowerId) {
        int totalQty = freshnessRepository.sumQuantityByFlowerIdAndIsSoldFalse(flowerId);
        floristicProductRepository.findById(flowerId).ifPresent(product -> {
            ProductStatus previousStatus = product.getStatus();
            product.setQuantity(totalQty);
            ProductStatus newStatus = determineProductStatus(totalQty);
            product.setStatus(newStatus);
            floristicProductRepository.save(product);
            log.info("Synced quantity {} to FloristicProduct id={}", totalQty, flowerId);

            if (newStatus == ProductStatus.CRITICAL || newStatus == ProductStatus.OUT_OF_STOCK) {
                if (previousStatus != newStatus) {
                    inventoryEventPublisher.publishLowStock(product.getId(), product.getName(), totalQty);
                }
            }
        });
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

    private void refreshProductDiscount(Long flowerId) {
        floristicProductRepository.findById(flowerId).ifPresent(product -> {
            int discountPercent = freshnessRepository.findOldestActiveBatchByFlowerId(flowerId).stream()
                    .findFirst()
                    .map(batch -> Optional.ofNullable(batch.getDiscountPercentage()).orElse(0))
                    .orElse(0);
            product.setDiscountPercent(discountPercent);
            floristicProductRepository.save(product);
            log.info("Synced discount {}% to FloristicProduct id={}", discountPercent, flowerId);
        });
    }

    private void publishFreshnessAlert(FreshnessCalendar entry, FreshnessStatus previousStatus) {
        if (entry == null) {
            return;
        }

        FreshnessStatus currentStatus = entry.getFreshnessStatus();
        if (currentStatus == null) {
            return;
        }

        if (previousStatus != null && previousStatus == currentStatus) {
            return;
        }

        if (currentStatus == FreshnessStatus.EXPIRED && previousStatus != FreshnessStatus.EXPIRED) {
            String productName = entry.getFlower() != null ? entry.getFlower().getName() : "Unknown product";
            inventoryEventPublisher.publishProductExpired(entry.getFlowerId(), productName, entry.getAvailableQuantity());
        }

        if ((currentStatus == FreshnessStatus.CRITICAL || currentStatus == FreshnessStatus.POOR)
                && previousStatus != currentStatus) {
            String productName = entry.getFlower() != null ? entry.getFlower().getName() : "Unknown product";
            inventoryEventPublisher.publishFreshnessAlert(
                    entry.getFlowerId(),
                    productName,
                    currentStatus.name(),
                    entry.getAvailableQuantity()
            );
        }
    }

    private int resolveQuantity(FreshnessCalendar entry, Integer requestedQuantity) {
        int availableQuantity = Optional.ofNullable(entry.getAvailableQuantity()).orElse(0);
        if (requestedQuantity == null || requestedQuantity <= 0) {
            return availableQuantity;
        }

        if (requestedQuantity > availableQuantity) {
            throw new IllegalArgumentException("Requested quantity exceeds available quantity");
        }

        return requestedQuantity;
    }

    private int countByStatus(List<FreshnessCalendar> items, FreshnessStatus status) {
        return items.stream()
            .filter(item -> item.getFreshnessStatus() == status)
            .mapToInt(FreshnessCalendar::getQuantity)
            .sum();
    }

    private String extractSourceReference(String notes) {
        if (notes == null || notes.isBlank()) {
            return null;
        }

        Pattern pattern = Pattern.compile("Поступление по заказу\\s+([^;]+)");
        Matcher matcher = pattern.matcher(notes);
        if (matcher.find()) {
            return matcher.group(1).trim();
        }

        return notes.split(";")[0].trim();
    }

    private String buildLabelValue(FreshnessCalendar entry) {
        return "FC-" + entry.getBatchNumber();
    }

    private String formatReservationEvent(FreshnessReservation reservation) {
        StringBuilder builder = new StringBuilder("Резерв ")
                .append(reservation.getStatus())
                .append(": ")
                .append(reservation.getReservedQuantity())
                .append(" (")
                .append(reservation.getReferenceType())
                .append('#')
                .append(reservation.getReferenceId())
                .append(")");

        if (reservation.getReason() != null && !reservation.getReason().isBlank()) {
            builder.append(" - ").append(reservation.getReason());
        }

        return builder.toString();
    }
}
