package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FreshnessStatsDto {

    private Integer totalItems;
    private Integer freshItems;
    private Integer goodItems;
    private Integer warningItems;
    private Integer criticalItems;
    private Integer expiredItems;

    private BigDecimal potentialLoss;
    private BigDecimal totalInventoryValue;

    private Integer itemsExpiringSoon; // в ближайшие 3 дня
    private Integer itemsRequiringDiscount;
}
