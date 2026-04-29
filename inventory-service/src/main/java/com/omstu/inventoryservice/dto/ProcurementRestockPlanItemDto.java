package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.RestockPriority;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProcurementRestockPlanItemDto {

    private Long productId;

    private String productName;

    private String articleNumber;

    private String categoryName;

    private Integer currentQuantity;

    private BigDecimal minStock;

    private Integer suggestedQuantity;

    private Integer safetyBuffer;

    private BigDecimal estimatedCost;

    private RestockPriority priority;

    private Integer freshnessDays;

    private String productType;
}