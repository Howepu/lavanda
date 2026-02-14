package com.omstu.bouquetservice.dto;

import com.omstu.bouquetservice.model.IngredientType;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetItemDto {
    private Long id;
    private Long materialId;
    private String materialName;
    private IngredientType ingredientType;
    private BigDecimal quantity;
    private BigDecimal unitPrice;
    private BigDecimal totalPrice;
}

