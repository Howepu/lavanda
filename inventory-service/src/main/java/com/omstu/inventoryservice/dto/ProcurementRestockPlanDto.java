package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProcurementRestockPlanDto {

    private List<ProcurementRestockPlanItemDto> items;

    private Integer totalSuggestedQuantity;

    private BigDecimal estimatedBudget;

    private Integer criticalCount;

    private Integer totalItems;

    private LocalDateTime generatedAt;
}