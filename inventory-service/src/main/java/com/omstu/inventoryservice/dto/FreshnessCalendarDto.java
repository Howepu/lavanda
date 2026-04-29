package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.model.BatchLifecycleStatus;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FreshnessCalendarDto {

    private Long id;

    @NotNull(message = "Flower ID is required")
    private Long flowerId;

    private String flowerName;

    @NotBlank(message = "Batch number is required")
    private String batchNumber;

    @NotNull(message = "Quantity is required")
    @Min(value = 1, message = "Quantity must be at least 1")
    private Integer quantity;

    private Integer receivedQuantity;

    private Integer consumedQuantity;

    private Integer writtenOffQuantity;

    private Integer reservedQuantity;

    @NotNull(message = "Delivery date is required")
    private LocalDate deliveryDate;

    @NotNull(message = "Expiry date is required")
    private LocalDate expiryDate;

    private FreshnessStatus freshnessStatus;

    private BatchLifecycleStatus lifecycleStatus;

    private String storageConditions;

    private Integer temperatureCelsius;

    private Integer humidityPercentage;

    private Integer discountPercentage;

    private Boolean isSold;

    private LocalDate soldDate;

    private LocalDateTime closedAt;

    private String closureReason;

    private String notes;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;

    // Вычисляемые поля
    private Integer freshnessPercentage;

    private Integer availableQuantity;

    private Long daysRemaining;

    private Long daysFromDelivery;

    private Integer recommendedDiscount;

    private String location;
}
