package com.omstu.lavanda.finance.dto;

import com.omstu.lavanda.finance.model.TransactionType;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateCategoryRequest {

    @NotBlank(message = "Название категории обязательно")
    private String name;

    @NotNull(message = "Тип категории обязателен")
    private TransactionType categoryType;

    private String description;
    private String colorCode = "#4A90E2";
    private Long parentId;
    private Integer sortOrder = 0;
}
