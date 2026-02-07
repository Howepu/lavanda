package com.omstu.lavanda.discount.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * DTO для статистики скидок
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiscountStatisticsDto {

    /**
     * Количество активных скидок
     */
    private long activeDiscountsCount;

    /**
     * Количество запланированных скидок
     */
    private long scheduledDiscountsCount;

    /**
     * Количество завершённых скидок
     */
    private long expiredDiscountsCount;

    /**
     * Общее количество использований за текущий месяц
     */
    private long totalUsagesThisMonth;

    /**
     * Общая сумма скидок (экономия клиентов)
     */
    private BigDecimal totalSavingsAmount;

    /**
     * Средний размер скидки
     */
    private BigDecimal averageDiscountAmount;

    /**
     * Самый популярный промокод
     */
    private String mostPopularPromoCode;

    /**
     * Количество использований самого популярного промокода
     */
    private int mostPopularPromoCodeUsages;
}
