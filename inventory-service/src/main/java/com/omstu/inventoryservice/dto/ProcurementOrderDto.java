package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.ProcurementOrderStatus;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProcurementOrderDto {

    private Long id;

    private String orderNumber;

    private Long supplierId;

    private String supplierName;

    private ProcurementOrderStatus status;

    private LocalDate orderDate;

    private LocalDate expectedDeliveryDate;

    private LocalDate receivedAt;

    private BigDecimal totalAmount;

    private String notes;

    private List<ProcurementOrderItemDto> items;

    private LocalDateTime createdAt;

    private LocalDateTime updatedAt;
}