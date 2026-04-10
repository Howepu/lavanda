package com.omstu.bouquetservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BouquetFefoPreviewDto {
    private Long templateId;
    private String templateName;
    private Integer flowerIngredientCount;
    private Integer requestedFlowerQuantity;
    private Integer availableFlowerQuantity;
    private Integer fulfilledFlowerQuantity;
    private Integer shortageFlowerQuantity;
    private Boolean fullyAllocated;
    private String selectionPolicy;
    private List<String> warnings;
    private List<BouquetFefoIngredientPlanDto> ingredientPlans;
}