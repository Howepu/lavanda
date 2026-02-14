package com.omstu.bouquetservice.dto;

import com.omstu.bouquetservice.model.IngredientType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetIngredientDto {
    private Long id;
    private Long materialId;
    private String materialName;
    private String materialArticle;
    private IngredientType ingredientType;
    private BigDecimal quantity;
    private String measurementUnit;
    private BigDecimal unitPrice;
    private BigDecimal totalPrice;
    private Boolean isSubstitutable;
    private String notes;
}

