package com.omstu.lavanda.order.event;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Сервис рассылки WebSocket-уведомлений.
 * Отправляет real-time обновления на фронтенд через STOMP.
 * 
 * Топики:
 * - /topic/orders         → обновления статусов заказов (для POS-страницы)
 * - /topic/notifications  → колокольчик в шапке фронтенда
 * - /topic/dashboard      → обновление дашборда (статистика)
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class WebSocketNotificationService {

    private final SimpMessagingTemplate messagingTemplate;

    /**
     * Отправить обновление заказа (для live POS-страницы)
     */
    public void sendOrderUpdate(OrderEvent event) {
        NotificationDto notification = NotificationDto.builder()
                .id(UUID.randomUUID().toString())
                .type(event.getEventType())
                .title(buildTitle(event))
                .message(buildMessage(event))
                .severity(getSeverity(event.getEventType()))
                .entityType("order")
                .entityId(event.getOrderId())
                .timestamp(LocalDateTime.now())
                .read(false)
                .build();

        messagingTemplate.convertAndSend("/topic/orders", notification);
        messagingTemplate.convertAndSend("/topic/notifications", notification);
        messagingTemplate.convertAndSend("/topic/dashboard", notification);

        log.debug("🔔 WebSocket: отправлено уведомление [{}] → {}", event.getEventType(), event.getOrderNumber());
    }

    /**
     * Отправить общее уведомление
     */
    public void sendNotification(String type, String title, String message,
                                  String severity, String entityType, Long entityId) {
        NotificationDto notification = NotificationDto.builder()
                .id(UUID.randomUUID().toString())
                .type(type)
                .title(title)
                .message(message)
                .severity(severity)
                .entityType(entityType)
                .entityId(entityId)
                .timestamp(LocalDateTime.now())
                .read(false)
                .build();

        messagingTemplate.convertAndSend("/topic/notifications", notification);
        log.debug("🔔 WebSocket: уведомление [{}] — {}", type, title);
    }

    private String buildTitle(OrderEvent event) {
        return switch (event.getEventType()) {
            case "ORDER_CREATED" -> "Новый заказ " + event.getOrderNumber();
            case "ORDER_STATUS_CHANGED" -> "Статус заказа " + event.getOrderNumber();
            case "ORDER_CANCELLED" -> "Заказ отменён " + event.getOrderNumber();
            case "ORDER_ASSIGNED" -> "Флорист назначен на " + event.getOrderNumber();
            default -> "Обновление заказа " + event.getOrderNumber();
        };
    }

    private String buildMessage(OrderEvent event) {
        return switch (event.getEventType()) {
            case "ORDER_CREATED" -> String.format("Клиент: %s, сумма: %s ₽",
                    event.getCustomerName(), event.getTotalAmount());
            case "ORDER_STATUS_CHANGED" -> String.format("Статус: %s → %s",
                    translateStatus(event.getPreviousStatus()), translateStatus(event.getNewStatus()));
            case "ORDER_CANCELLED" -> "Причина: " + (event.getNotes() != null ? event.getNotes() : "не указана");
            case "ORDER_ASSIGNED" -> "Флорист ID: " + event.getAssignedFloristId();
            default -> "";
        };
    }

    private String getSeverity(String eventType) {
        return switch (eventType) {
            case "ORDER_CREATED" -> "info";
            case "ORDER_STATUS_CHANGED" -> "success";
            case "ORDER_CANCELLED" -> "warning";
            case "ORDER_ASSIGNED" -> "info";
            default -> "info";
        };
    }

    private String translateStatus(String status) {
        if (status == null) return "";
        return switch (status) {
            case "NEW" -> "Новый";
            case "CONFIRMED" -> "Подтверждён";
            case "IN_PROGRESS" -> "В работе";
            case "READY" -> "Готов";
            case "OUT_FOR_DELIVERY" -> "В доставке";
            case "DELIVERED" -> "Доставлен";
            case "CANCELLED" -> "Отменён";
            case "RETURNED" -> "Возвращён";
            default -> status;
        };
    }
}
