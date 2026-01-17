package com.omstu.inventoryservice.dto;

import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetItemDto {
    
    private Long id;
    
    private Long bouquetId;
    
    @NotNull(message = "Product ID cannot be null")
    private Long productId;
    
    private String productName;
    
    @NotNull(message = "Quantity cannot be null")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;
    
    @DecimalMin(value = "0.0", inclusive = true, message = "Item price must be non-negative")
    private BigDecimal itemPrice;
}
