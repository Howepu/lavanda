package com.omstu.lavanda.order.event;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.omstu.lavanda.order.config.KafkaConfig;
import com.omstu.lavanda.order.event.outbox.OutboxEvent;
import com.omstu.lavanda.order.event.outbox.OutboxEventRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.UUID;

/**
 * Публикатор событий заказов (через Outbox Pattern).
 * Сохраняет события в таблицу Outbox для гарантированной доставки.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OrderEventPublisher {

    private final OutboxEventRepository outboxEventRepository;
    private final ObjectMapper objectMapper;

    private void saveOutboxEvent(String topic, String aggregateId, OrderEvent event) {
        try {
            String payload = objectMapper.writeValueAsString(event);
            OutboxEvent outboxEvent = OutboxEvent.builder()
                    .id(UUID.randomUUID())
                    .aggregateType("Order")
                    .aggregateId(aggregateId)
                    .topic(topic)
                    .payload(payload)
                    .createdAt(LocalDateTime.now())
                    .processed(false)
                    .build();
            outboxEventRepository.save(outboxEvent);
        } catch (Exception e) {
            log.error("Failed to serialize event payload to outbox", e);
            throw new RuntimeException("Serialization error for outbox", e);
        }
    }

    public void publishOrderCreated(OrderEvent event) {
        log.info("📦 Запись события в Outbox: заказ создан [{}]", event.getOrderNumber());
        saveOutboxEvent(KafkaConfig.TOPIC_ORDER_CREATED, String.valueOf(event.getOrderId()), event);
    }

    public void publishOrderStatusChanged(OrderEvent event) {
        log.info("📦 Запись события в Outbox: статус заказа [{}] изменён {} → {}",
                event.getOrderNumber(), event.getPreviousStatus(), event.getNewStatus());
        saveOutboxEvent(KafkaConfig.TOPIC_ORDER_STATUS_CHANGED, String.valueOf(event.getOrderId()), event);
    }

    public void publishOrderCancelled(OrderEvent event) {
        log.info("📦 Запись события в Outbox: заказ отменён [{}]", event.getOrderNumber());
        saveOutboxEvent(KafkaConfig.TOPIC_ORDER_CANCELLED, String.valueOf(event.getOrderId()), event);
    }

    public void publishFloristAssigned(OrderEvent event) {
        log.info("📦 Запись события в Outbox: флорист {} назначен на заказ [{}]",
                event.getAssignedFloristId(), event.getOrderNumber());
        saveOutboxEvent(KafkaConfig.TOPIC_ORDER_ASSIGNED, String.valueOf(event.getOrderId()), event);
    }
}
