package com.omstu.lavanda.order.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.io.Serializable;
import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Событие, публикуемое при изменении заказа.
 * Используется для межсервисной коммуникации через Apache Kafka.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class OrderEvent implements Serializable {

    private String eventType;      // ORDER_CREATED, ORDER_STATUS_CHANGED, ORDER_CANCELLED, ORDER_ASSIGNED
    private Long orderId;
    private String orderNumber;
    private String previousStatus;
    private String newStatus;
    private String customerName;
    private String customerPhone;
    private Long assignedFloristId;
    private BigDecimal totalAmount;
    private String notes;
    private LocalDateTime timestamp;

    public static OrderEvent created(Long orderId, String orderNumber, String customerName,
                                     String customerPhone, BigDecimal totalAmount) {
        return OrderEvent.builder()
                .eventType("ORDER_CREATED")
                .orderId(orderId)
                .orderNumber(orderNumber)
                .customerName(customerName)
                .customerPhone(customerPhone)
                .totalAmount(totalAmount)
                .newStatus("NEW")
                .timestamp(LocalDateTime.now())
                .build();
    }

    public static OrderEvent statusChanged(Long orderId, String orderNumber, String previousStatus,
                                           String newStatus, Long floristId) {
        return OrderEvent.builder()
                .eventType("ORDER_STATUS_CHANGED")
                .orderId(orderId)
                .orderNumber(orderNumber)
                .previousStatus(previousStatus)
                .newStatus(newStatus)
                .assignedFloristId(floristId)
                .timestamp(LocalDateTime.now())
                .build();
    }

    public static OrderEvent cancelled(Long orderId, String orderNumber, String reason) {
        return OrderEvent.builder()
                .eventType("ORDER_CANCELLED")
                .orderId(orderId)
                .orderNumber(orderNumber)
                .newStatus("CANCELLED")
                .notes(reason)
                .timestamp(LocalDateTime.now())
                .build();
    }

    public static OrderEvent floristAssigned(Long orderId, String orderNumber, Long floristId) {
        return OrderEvent.builder()
                .eventType("ORDER_ASSIGNED")
                .orderId(orderId)
                .orderNumber(orderNumber)
                .assignedFloristId(floristId)
                .timestamp(LocalDateTime.now())
                .build();
    }
}
