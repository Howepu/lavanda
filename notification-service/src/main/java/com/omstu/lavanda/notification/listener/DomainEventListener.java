package com.omstu.lavanda.notification.listener;

import com.omstu.lavanda.notification.config.NotificationProperties;
import com.omstu.lavanda.notification.model.NotificationChannel;
import com.omstu.lavanda.notification.service.NotificationRequest;
import com.omstu.lavanda.notification.service.NotificationService;
import com.omstu.lavanda.notification.template.TemplateRegistry;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.Map;
import java.util.function.Consumer;

/**
 * Слушатели доменных топиков. Конвертируют входящие события в запросы на
 * отправку уведомлений. Контактные данные в демо-режиме берутся из
 * {@link NotificationProperties} (в продакшене — из customer-service).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class DomainEventListener {

    private static final String GROUP = "notification-service-group";

    private final NotificationService notificationService;
    private final NotificationProperties properties;

    @KafkaListener(topics = "lavanda.order.created", groupId = GROUP)
    public void onOrderCreated(Map<String, Object> event) {
        log.info("📥 order.created {}", event.get("orderNumber"));
        String eventId = "order-" + event.get("orderId") + "-CREATED";
        sendToCustomer(TemplateRegistry.ORDER_CREATED, eventId, event);
    }

    @KafkaListener(topics = "lavanda.order.status-changed", groupId = GROUP)
    public void onOrderStatusChanged(Map<String, Object> event) {
        log.info("📥 order.status-changed {} → {}", event.get("orderNumber"), event.get("newStatus"));
        String newStatus = String.valueOf(event.get("newStatus"));
        if ("READY".equalsIgnoreCase(newStatus)) {
            String eventId = "order-" + event.get("orderId") + "-READY";
            sendToCustomer(TemplateRegistry.ORDER_READY, eventId, event);
            return;
        }
        String eventId = "order-" + event.get("orderId") + "-STATUS-" + newStatus;
        sendToCustomer(TemplateRegistry.ORDER_STATUS_CHANGED, eventId, event);
    }

    @KafkaListener(topics = "lavanda.order.cancelled", groupId = GROUP)
    public void onOrderCancelled(Map<String, Object> event) {
        log.info("📥 order.cancelled {}", event.get("orderNumber"));
        String eventId = "order-" + event.get("orderId") + "-CANCELLED";
        sendToCustomer(TemplateRegistry.ORDER_CANCELLED, eventId, event);
    }

    @KafkaListener(topics = "lavanda.order.assigned", groupId = GROUP)
    public void onOrderAssigned(Map<String, Object> event) {
        log.info("📥 order.assigned {} → florist {}", event.get("orderNumber"), event.get("assignedFloristId"));
        String eventId = "order-" + event.get("orderId") + "-ASSIGNED-" + event.get("assignedFloristId");
        sendToStaff(TemplateRegistry.ORDER_ASSIGNED, eventId, event);
    }

    @KafkaListener(topics = "lavanda.bouquet.assembled", groupId = GROUP)
    public void onBouquetAssembled(Map<String, Object> event) {
        log.info("📥 bouquet.assembled order={}", event.get("orderId"));
        String eventId = "bouquet-" + event.get("bouquetId") + "-ASSEMBLED";
        sendToCustomer(TemplateRegistry.BOUQUET_ASSEMBLED, eventId, event);
    }

    @KafkaListener(topics = "lavanda.freshness.expired", groupId = GROUP)
    public void onFreshnessExpired(Map<String, Object> event) {
        log.info("📥 freshness.expired product={}", event.get("productName"));
        String eventId = "freshness-" + event.get("productId") + "-EXPIRED-" + event.get("timestamp");
        sendToStaff(TemplateRegistry.FRESHNESS_EXPIRED, eventId, event);
    }

    @KafkaListener(topics = "lavanda.freshness.alert", groupId = GROUP)
    public void onFreshnessAlert(Map<String, Object> event) {
        log.info("📥 freshness.alert product={} status={}", event.get("productName"), event.get("freshnessStatus"));
        String eventId = "freshness-" + event.get("productId") + "-ALERT-" + event.get("timestamp");
        sendToStaff(TemplateRegistry.FRESHNESS_ALERT, eventId, event);
    }

    @KafkaListener(topics = "lavanda.inventory.low-stock", groupId = GROUP)
    public void onLowStock(Map<String, Object> event) {
        log.info("📥 inventory.low-stock product={} qty={}", event.get("productName"), event.get("currentQuantity"));
        String eventId = "stock-" + event.get("productId") + "-LOW-" + event.get("timestamp");
        sendToStaff(TemplateRegistry.LOW_STOCK, eventId, event);
    }

    // ---------------------------------------------------------------------

    /** Рассылка клиенту (email + telegram, если контакты заданы). */
    private void sendToCustomer(String template, String eventId, Map<String, Object> model) {
        var r = properties.getDefaultRecipients();
        String modelPhone = model != null && model.get("customerPhone") != null
            ? String.valueOf(model.get("customerPhone"))
            : null;
        String phone = (modelPhone != null && !modelPhone.isBlank())
            ? modelPhone
            : r.getCustomerPhone();
        fanOut(template, eventId, model,
                NotificationChannel.EMAIL, r.getCustomerEmail(),
                NotificationChannel.TELEGRAM, r.getCustomerTelegramChatId());
        fanOut(template, eventId, model,
            NotificationChannel.SMS, phone,
            null, null);
    }

    /** Рассылка сотруднику (Telegram). */
    private void sendToStaff(String template, String eventId, Map<String, Object> model) {
        var r = properties.getDefaultRecipients();
        fanOut(template, eventId, model,
                NotificationChannel.TELEGRAM, r.getStaffTelegramChatId(),
                null, null);
    }

    private void fanOut(
            String template, String eventId, Map<String, Object> model,
            NotificationChannel ch1, String to1,
            NotificationChannel ch2, String to2
    ) {
        Consumer<NotificationRequest> safeSend = req -> {
            try {
                notificationService.enqueueAndSend(req);
            } catch (Exception e) {
                // не кидаем — иначе listener упадёт и всё сообщение уйдёт в DLT;
                // статус уже сохранён в БД, фронт сможет сделать retry.
                log.error("Notification failed: template={}, recipient={}, err={}",
                        req.getTemplateCode(), req.getRecipient(), e.getMessage());
            }
        };
        if (ch1 != null && to1 != null && !to1.isBlank()) {
            safeSend.accept(NotificationRequest.builder()
                    .templateCode(template)
                    .channel(ch1)
                    .recipient(to1)
                    .eventId(eventId + "-" + ch1)
                    .model(model)
                    .build());
        }
        if (ch2 != null && to2 != null && !to2.isBlank()) {
            safeSend.accept(NotificationRequest.builder()
                    .templateCode(template)
                    .channel(ch2)
                    .recipient(to2)
                    .eventId(eventId + "-" + ch2)
                    .model(model)
                    .build());
        }
    }
}
