package com.omstu.lavanda.order.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.omstu.lavanda.order.model.OrderStatus;
import com.omstu.lavanda.order.model.ProductionTaskStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ProductionTaskDto {

    private Long id;

    private Long orderId;

    private String orderNumber;

    private OrderStatus orderStatus;

    private ProductionTaskStatus taskStatus;

    private String customerName;

    private String customerPhone;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime deliveryDate;

    private BigDecimal totalAmount;

    private BigDecimal finalAmount;

    private String notes;

    private String taskDescription;

    private Long assignedFloristId;

    private List<OrderItemDto> items;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime reservedAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime startedAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime completedAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime createdAt;

    @JsonFormat(pattern = "yyyy-MM-dd'T'HH:mm:ss")
    private LocalDateTime updatedAt;
}