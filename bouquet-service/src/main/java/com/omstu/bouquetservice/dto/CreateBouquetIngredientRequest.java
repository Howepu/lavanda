package com.omstu.bouquetservice.dto;

import com.omstu.bouquetservice.model.IngredientType;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateBouquetIngredientRequest {
    @NotNull(message = "ID материала обязателен")
    private Long materialId;

    private String materialName;
    private String materialArticle;

    @NotNull(message = "Тип ингредиента обязателен")
    private IngredientType ingredientType;

    @NotNull(message = "Количество обязательно")
    private BigDecimal quantity;

    private String measurementUnit;
    private BigDecimal unitPrice;
    private Boolean isSubstitutable;
    private String notes;
}

