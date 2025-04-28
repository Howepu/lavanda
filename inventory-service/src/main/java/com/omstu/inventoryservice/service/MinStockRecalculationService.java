package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.MinStockRecalculationResultDto;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.model.Season;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;

@Slf4j
@Service
@RequiredArgsConstructor
public class MinStockRecalculationService {

    private static final int RECENT_WINDOW_DAYS = 30;
    private static final int PREVIOUS_WINDOW_DAYS = 30;
    private static final int LEAD_TIME_DAYS = 5;
    private static final double SAFETY_FACTOR = 1.2;

    private static final int DEFAULT_MIN_STOCK = 10;
    private static final int MIN_STOCK_FLOOR = 5;
    private static final int MIN_UPDATE_DELTA = 3;

    private static final double TREND_MIN = 0.7;
    private static final double TREND_MAX = 1.4;
    private static final double TREND_BOOST_NO_PREV = 1.2;

    private static final double SEASON_MATCH_FACTOR = 1.2;
    private static final double SEASON_ADJACENT_FACTOR = 1.0;
    private static final double SEASON_OFF_FACTOR = 0.85;

    private final FloristicProductRepository floristicProductRepository;
    private final FreshnessCalendarRepository freshnessCalendarRepository;

    @Transactional
    public MinStockRecalculationResultDto recalculate(LocalDate asOfDate) {
        LocalDate recalculationDate = asOfDate != null ? asOfDate : LocalDate.now();
        LocalDate recentStart = recalculationDate.minusDays(RECENT_WINDOW_DAYS);
        LocalDate previousStart = recalculationDate.minusDays(RECENT_WINDOW_DAYS + PREVIOUS_WINDOW_DAYS);
        LocalDate recentEndExclusive = recalculationDate.plusDays(1);

        List<FreshnessCalendar> completedBatches =
                freshnessCalendarRepository.findCompletedBatches(recalculationDate);

        Map<Long, Integer> recentSales = sumConsumedByFlowerId(completedBatches, recentStart, recentEndExclusive);
        Map<Long, Integer> previousSales = sumConsumedByFlowerId(completedBatches, previousStart, recentStart);

        List<FloristicProduct> products = floristicProductRepository.findAll();
        List<FloristicProduct> updates = new ArrayList<>();

        int updatedCount = 0;
        int unchangedCount = 0;
        int skippedNoSalesCount = 0;
        int defaultedCount = 0;

        for (FloristicProduct product : products) {
            if (product.getId() == null) {
                continue;
            }

            int recentSold = recentSales.getOrDefault(product.getId(), 0);
            int previousSold = previousSales.getOrDefault(product.getId(), 0);
            BigDecimal currentMinStock = product.getMinStock();

            Integer computedMinStock = computeMinStock(product, recalculationDate, recentSold, previousSold);
            if (computedMinStock == null) {
                if (currentMinStock == null) {
                    product.setMinStock(toBigDecimal(DEFAULT_MIN_STOCK));
                    updates.add(product);
                    updatedCount++;
                    defaultedCount++;
                } else {
                    skippedNoSalesCount++;
                }
                continue;
            }

            if (shouldUpdate(currentMinStock, computedMinStock)) {
                product.setMinStock(toBigDecimal(computedMinStock));
                updates.add(product);
                updatedCount++;
            } else {
                unchangedCount++;
            }
        }

        if (!updates.isEmpty()) {
            floristicProductRepository.saveAll(updates);
        }

        log.info("Min stock recalculated: updated={}, unchanged={}, skippedNoSales={}, defaulted={}",
                updatedCount, unchangedCount, skippedNoSalesCount, defaultedCount);

        return new MinStockRecalculationResultDto(
                updatedCount,
                unchangedCount,
                skippedNoSalesCount,
                defaultedCount,
                RECENT_WINDOW_DAYS,
                PREVIOUS_WINDOW_DAYS,
                LEAD_TIME_DAYS,
                SAFETY_FACTOR,
                LocalDateTime.now()
        );
    }

    private Integer computeMinStock(FloristicProduct product, LocalDate asOfDate, int recentSold, int previousSold) {
        if (recentSold <= 0 && previousSold <= 0) {
            return null;
        }

        double baseDaily = recentSold > 0
                ? recentSold / (double) RECENT_WINDOW_DAYS
                : (previousSold / (double) PREVIOUS_WINDOW_DAYS) * 0.7;

        double trendFactor = resolveTrendFactor(recentSold, previousSold);
        double seasonFactor = resolveSeasonFactor(product, asOfDate);

        double rawMinStock = baseDaily * LEAD_TIME_DAYS * SAFETY_FACTOR * trendFactor * seasonFactor;
        int calculated = (int) Math.ceil(rawMinStock);
        return Math.max(calculated, MIN_STOCK_FLOOR);
    }

    private double resolveTrendFactor(int recentSold, int previousSold) {
        if (recentSold > 0 && previousSold > 0) {
            double ratio = recentSold / (double) previousSold;
            return clamp(ratio, TREND_MIN, TREND_MAX);
        }
        if (recentSold > 0 && previousSold == 0) {
            return TREND_BOOST_NO_PREV;
        }
        return 1.0;
    }

    private double resolveSeasonFactor(FloristicProduct product, LocalDate date) {
        if (product == null) {
            return 1.0;
        }

        Season productSeason = product.getSeason();
        Boolean seasonal = product.getIsSeasonal();

        if (productSeason == null || productSeason == Season.ALL_YEAR || seasonal == null || !seasonal) {
            return 1.0;
        }

        Season currentSeason = resolveSeason(date);
        if (productSeason == currentSeason) {
            return SEASON_MATCH_FACTOR;
        }
        if (isAdjacentSeason(productSeason, currentSeason)) {
            return SEASON_ADJACENT_FACTOR;
        }
        return SEASON_OFF_FACTOR;
    }

    private Season resolveSeason(LocalDate date) {
        int month = date.getMonthValue();
        if (month == 12 || month <= 2) {
            return Season.WINTER;
        }
        if (month <= 5) {
            return Season.SPRING;
        }
        if (month <= 8) {
            return Season.SUMMER;
        }
        return Season.AUTUMN;
    }

    private boolean isAdjacentSeason(Season productSeason, Season currentSeason) {
        return (productSeason == Season.WINTER && (currentSeason == Season.AUTUMN || currentSeason == Season.SPRING))
                || (productSeason == Season.SPRING && (currentSeason == Season.WINTER || currentSeason == Season.SUMMER))
                || (productSeason == Season.SUMMER && (currentSeason == Season.SPRING || currentSeason == Season.AUTUMN))
                || (productSeason == Season.AUTUMN && (currentSeason == Season.SUMMER || currentSeason == Season.WINTER));
    }

    private Map<Long, Integer> sumConsumedByFlowerId(List<FreshnessCalendar> batches,
                                                     LocalDate startInclusive,
                                                     LocalDate endExclusive) {
        Map<Long, Integer> totals = new HashMap<>();
        if (batches == null || batches.isEmpty()) {
            return totals;
        }

        for (FreshnessCalendar batch : batches) {
            LocalDate closeDate = resolveCloseDate(batch);
            if (closeDate == null) {
                continue;
            }
            if (closeDate.isBefore(startInclusive) || !closeDate.isBefore(endExclusive)) {
                continue;
            }

            int consumed = safe(batch.getConsumedQuantity());
            if (consumed <= 0) {
                continue;
            }

            if (batch.getFlowerId() == null) {
                continue;
            }

            totals.merge(batch.getFlowerId(), consumed, Integer::sum);
        }

        return totals;
    }

    private LocalDate resolveCloseDate(FreshnessCalendar batch) {
        if (batch == null) {
            return null;
        }
        if (batch.getClosedAt() != null) {
            return batch.getClosedAt().toLocalDate();
        }
        if (batch.getSoldDate() != null) {
            return batch.getSoldDate();
        }
        if (batch.getExpiryDate() != null && batch.getFreshnessStatus() == FreshnessStatus.EXPIRED) {
            return batch.getExpiryDate();
        }
        if (batch.getUpdatedAt() != null) {
            return batch.getUpdatedAt().toLocalDate();
        }
        return null;
    }

    private boolean shouldUpdate(BigDecimal currentMinStock, int newValue) {
        if (currentMinStock == null) {
            return true;
        }
        double current = currentMinStock.doubleValue();
        return Math.abs(current - newValue) >= MIN_UPDATE_DELTA;
    }

    private BigDecimal toBigDecimal(int value) {
        return BigDecimal.valueOf(value).setScale(2, RoundingMode.HALF_UP);
    }

    private double clamp(double value, double min, double max) {
        if (value < min) {
            return min;
        }
        if (value > max) {
            return max;
        }
        return value;
    }

    private int safe(Integer value) {
        return value != null ? value : 0;
    }
}
