package com.omstu.lavanda.order.event;

import com.omstu.lavanda.order.config.KafkaConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

/**
 * Публикатор событий заказов в Apache Kafka.
 * Отправляет события в соответствующие топики для подписчиков (bouquet-service, inventory-service и др.)
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OrderEventPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishOrderCreated(OrderEvent event) {
        log.info("📤 Публикация события: заказ создан [{}]", event.getOrderNumber());
        kafkaTemplate.send(KafkaConfig.TOPIC_ORDER_CREATED, String.valueOf(event.getOrderId()), event);
    }

    public void publishOrderStatusChanged(OrderEvent event) {
        log.info("📤 Публикация события: статус заказа [{}] изменён {} → {}",
                event.getOrderNumber(), event.getPreviousStatus(), event.getNewStatus());
        kafkaTemplate.send(KafkaConfig.TOPIC_ORDER_STATUS_CHANGED, String.valueOf(event.getOrderId()), event);
    }

    public void publishOrderCancelled(OrderEvent event) {
        log.info("📤 Публикация события: заказ отменён [{}]", event.getOrderNumber());
        kafkaTemplate.send(KafkaConfig.TOPIC_ORDER_CANCELLED, String.valueOf(event.getOrderId()), event);
    }

    public void publishFloristAssigned(OrderEvent event) {
        log.info("📤 Публикация события: флорист {} назначен на заказ [{}]",
                event.getAssignedFloristId(), event.getOrderNumber());
        kafkaTemplate.send(KafkaConfig.TOPIC_ORDER_ASSIGNED, String.valueOf(event.getOrderId()), event);
    }
}
