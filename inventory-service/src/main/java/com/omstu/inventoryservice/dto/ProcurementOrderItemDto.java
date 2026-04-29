package com.omstu.inventoryservice.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProcurementOrderItemDto {

    private Long id;

    @NotNull(message = "Product ID is required")
    private Long productId;

    private String productName;

    private String articleNumber;

    @NotNull(message = "Ordered quantity is required")
    @Min(value = 1, message = "Ordered quantity must be at least 1")
    private Integer quantityOrdered;

    private Integer quantityReceived;

    private BigDecimal unitPrice;

    private BigDecimal lineTotal;

    private String batchNumber;

    private LocalDate deliveryDate;

    private LocalDate expiryDate;

    private String notes;

    private String productType;
}