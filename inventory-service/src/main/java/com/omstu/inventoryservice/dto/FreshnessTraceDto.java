package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.BatchLifecycleStatus;
import com.omstu.inventoryservice.model.FreshnessStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class FreshnessTraceDto {

    private Long id;
    private Long flowerId;
    private String flowerName;
    private String batchNumber;
    private String sourceReference;
    private Integer quantity;
    private Integer receivedQuantity;
    private Integer consumedQuantity;
    private Integer writtenOffQuantity;
    private Integer reservedQuantity;
    private Integer availableQuantity;
    private FreshnessStatus freshnessStatus;
    private BatchLifecycleStatus lifecycleStatus;
    private LocalDate deliveryDate;
    private LocalDate expiryDate;
    private LocalDate soldDate;
    private LocalDateTime closedAt;
    private String closureReason;
    private String qrCodeValue;
    private String barcodeValue;
    private List<String> events;
}