package com.omstu.lavanda.order.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO для агрегированных данных продаж за день (для прогнозирования спроса)
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DailySalesDto {

    private LocalDate date;

    private long orderCount;

    private BigDecimal totalRevenue;

    private BigDecimal totalQuantity;
}
