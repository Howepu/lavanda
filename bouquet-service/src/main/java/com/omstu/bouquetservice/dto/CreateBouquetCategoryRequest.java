package com.omstu.bouquetservice.dto;

import jakarta.validation.constraints.NotBlank;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class CreateBouquetCategoryRequest {
    @NotBlank(message = "Название категории обязательно")
    private String name;
    private String description;
    private Integer sortOrder;
}

