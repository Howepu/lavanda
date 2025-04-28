package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class MinStockRecalculationResultDto {

    private Integer updatedCount;

    private Integer unchangedCount;

    private Integer skippedNoSalesCount;

    private Integer defaultedCount;

    private Integer recentWindowDays;

    private Integer previousWindowDays;

    private Integer leadTimeDays;

    private Double safetyFactor;

    private LocalDateTime recalculatedAt;
}
