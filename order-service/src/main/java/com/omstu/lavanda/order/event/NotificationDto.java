package com.omstu.lavanda.order.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO уведомления для WebSocket / фронтенда.
 */
@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class NotificationDto {

    private String id;
    private String type;       // ORDER_CREATED, ORDER_STATUS_CHANGED, BOUQUET_ASSEMBLED, LOW_STOCK, FRESHNESS_DISCOUNT, FRESHNESS_ALERT
    private String title;
    private String message;
    private String severity;   // info, warning, success, error
    private String entityType; // order, bouquet, product
    private Long entityId;
    private LocalDateTime timestamp;
    private boolean read;
}
