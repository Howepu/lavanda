package com.omstu.bouquetservice.dto;

import com.omstu.bouquetservice.model.Season;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateBouquetTemplateRequest {
    @NotBlank(message = "Название букета обязательно")
    private String name;

    private String articleNumber;
    private String description;
    private Long categoryId;

    @NotNull(message = "Базовая цена обязательна")
    private BigDecimal basePrice;

    private BigDecimal markupPercent;
    private Integer assemblyTimeMinutes;
    private Integer complexityLevel;
    private String imageUrl;
    private Boolean isSeasonal;
    private Season season;

    private List<CreateBouquetIngredientRequest> ingredients;
}

