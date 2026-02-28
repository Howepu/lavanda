package com.omstu.lavanda.order.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO для агрегированных данных продаж конкретного товара за день
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductSalesDto {

    private LocalDate date;

    private Long productId;

    private String productName;

    private String productType;

    private BigDecimal totalQuantity;

    private BigDecimal totalRevenue;

    private long orderCount;
}
