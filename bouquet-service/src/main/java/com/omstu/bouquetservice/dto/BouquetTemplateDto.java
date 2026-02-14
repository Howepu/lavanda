package com.omstu.bouquetservice.dto;

import com.omstu.bouquetservice.model.Season;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetTemplateDto {
    private Long id;
    private String name;
    private String articleNumber;
    private String description;
    private Long categoryId;
    private String categoryName;
    private BigDecimal basePrice;
    private BigDecimal costPrice;
    private BigDecimal markupPercent;
    private BigDecimal recommendedPrice;
    private Double rating;
    private Integer salesCount;
    private Integer assemblyTimeMinutes;
    private Integer complexityLevel;
    private String imageUrl;
    private Boolean isActive;
    private Boolean isSeasonal;
    private Season season;
    private LocalDateTime createdAt;
    private LocalDateTime updatedAt;
    private List<BouquetIngredientDto> ingredients;
}

