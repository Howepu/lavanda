package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.ProductStatus;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductDto {
    
    private Long id;
    
    @NotBlank(message = "Product name cannot be blank")
    @Size(max = 255, message = "Product name must be less than 255 characters")
    private String name;
    
    @NotBlank(message = "Article number cannot be blank")
    @Size(max = 50, message = "Article number must be less than 50 characters")
    private String articleNumber;
    
    @NotNull(message = "Category ID cannot be null")
    private Long categoryId;
    
    private String categoryName;
    
    @DecimalMin(value = "0.0", inclusive = true, message = "Price must be non-negative")
    private BigDecimal price;
    
    @Min(value = 0, message = "Quantity must be non-negative")
    private Integer quantity;
    
    private ProductStatus status;
    
    @Size(max = 1000, message = "Description must be less than 1000 characters")
    private String description;

    @Min(value = 0, message = "Discount percent must be non-negative")
    private Integer discountPercent = 0;

    /** URL изображения товара в MinIO */
    private String imageUrl;
}
