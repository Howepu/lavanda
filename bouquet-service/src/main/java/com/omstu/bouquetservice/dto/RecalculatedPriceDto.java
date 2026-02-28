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
public class RecalculatedPriceDto {
    private Long templateId;
    private String templateName;
    private BigDecimal originalCostPrice;
    private BigDecimal newCostPrice;
    private BigDecimal originalBasePrice;
    private BigDecimal newBasePrice;
    private BigDecimal markupPercent;
    private Integer discountedIngredientsCount;
    private List<IngredientPriceChange> ingredientChanges;

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class IngredientPriceChange {
        private Long materialId;
        private String materialName;
        private String ingredientType;
        private BigDecimal originalUnitPrice;
        private BigDecimal effectiveUnitPrice;
        private Integer discountPercentage;
        private BigDecimal quantity;
        private BigDecimal originalTotal;
        private BigDecimal newTotal;
    }
}
