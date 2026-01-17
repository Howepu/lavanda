package com.omstu.inventoryservice.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetTemplateDto {
    
    private Long id;
    
    @NotBlank(message = "Bouquet template name cannot be blank")
    @Size(max = 255, message = "Bouquet template name must be less than 255 characters")
    private String name;
    
    @Size(max = 1000, message = "Description must be less than 1000 characters")
    private String description;
    
    @DecimalMin(value = "0.0", inclusive = true, message = "Base price must be non-negative")
    private BigDecimal basePrice;
    
    private Double rating;
    
    @Valid
    @NotEmpty(message = "Bouquet template must have at least one item")
    private List<BouquetTemplateItemDto> items = new ArrayList<>();
}
