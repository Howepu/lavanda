package com.omstu.bouquetservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BouquetFefoIngredientPlanDto {
    private Long materialId;
    private String materialName;
    private String ingredientType;
    private BigDecimal requestedQuantity;
    private Integer allocationQuantity;
    private Boolean roundedUp;
    private Boolean allocationApplicable;
    private Integer availableQuantity;
    private Integer fulfilledQuantity;
    private Integer shortageQuantity;
    private Boolean fullyAllocated;
    private String selectionPolicy;
    private String note;
    private List<BouquetFefoBatchAllocationDto> batchAllocations;
}