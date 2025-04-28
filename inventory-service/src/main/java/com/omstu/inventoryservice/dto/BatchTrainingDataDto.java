package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

/**
 * DTO для экспорта данных завершённых партий (проданных / списанных / просроченных)
 * в forecast-service для обучения ML-модели на реальных данных.
 *
 * Каждая запись = один факт: «партия с такими параметрами, при такой скидке → продана или нет».
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BatchTrainingDataDto {

    /** Процент свежести на момент закрытия (примерный — рассчитан по delivery/expiry/sold/today). */
    private Double freshnessPercentage;

    /** Температура хранения (°C). */
    private Double temperature;

    /** Влажность хранения (%). */
    private Double humidity;

    /** Количество оставшегося товара на момент скидки. */
    private Integer stockQuantity;

    /** Дней от применения скидки до истечения срока. */
    private Double daysRemaining;

    /** Скидка, которая была применена (0-60 %). */
    private Integer discountApplied;

    /** День недели продажи/закрытия (0=пн, 6=вс). */
    private Integer dayOfWeek;

    /** Месяц закрытия (1-12). */
    private Integer month;

    /** Была ли партия реально продана (true) или списана/просрочена (false). */
    private Boolean sold;

    /** Реальное название цветка/товара (роза, тюльпан, пион и т.д.). */
    private String flowerName;

    /** Название категории цветка (роза, лилия, хризантема и т.д.). */
    private String flowerCategory;

    /** ID цветка. */
    private Long flowerId;

    /** Дата закрытия партии. */
    private LocalDate closedDate;
}
