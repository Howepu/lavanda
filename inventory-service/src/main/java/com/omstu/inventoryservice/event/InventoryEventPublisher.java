package com.omstu.inventoryservice.event;

import com.omstu.inventoryservice.config.KafkaConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Публикатор событий инвентаря в Apache Kafka.
 * Автоматические триггеры на скидку при приближении срока годности.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class InventoryEventPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishFreshnessDiscountApplied(Long productId, String productName,
                                                 Integer discountPercentage, long daysRemaining) {
        log.info("📤 Событие: автоскидка {}% для [{}] (осталось {} дн.)",
                discountPercentage, productName, daysRemaining);
        Map<String, Object> event = Map.of(
                "eventType", "FRESHNESS_DISCOUNT_APPLIED",
                "productId", productId,
                "productName", productName,
                "discountPercentage", discountPercentage,
                "daysRemaining", daysRemaining,
                "timestamp", LocalDateTime.now().toString()
        );
        kafkaTemplate.send(KafkaConfig.TOPIC_FRESHNESS_DISCOUNT, String.valueOf(productId), event);
    }

    public void publishProductExpired(Long productId, String productName, Integer quantity) {
        log.info("📤 Событие: товар истёк [{}], кол-во: {}", productName, quantity);
        Map<String, Object> event = Map.of(
                "eventType", "FRESHNESS_EXPIRED",
                "productId", productId,
                "productName", productName,
                "quantity", quantity,
                "timestamp", LocalDateTime.now().toString()
        );
        kafkaTemplate.send(KafkaConfig.TOPIC_FRESHNESS_EXPIRED, String.valueOf(productId), event);
    }

    public void publishFreshnessAlert(Long productId, String productName, String freshnessStatus, Integer quantity) {
        log.info("📤 Событие: ухудшение свежести [{}], статус={}, кол-во: {}",
                productName, freshnessStatus, quantity);
        Map<String, Object> event = Map.of(
                "eventType", "FRESHNESS_ALERT",
                "productId", productId,
                "productName", productName,
                "freshnessStatus", freshnessStatus,
                "quantity", quantity,
                "timestamp", LocalDateTime.now().toString()
        );
        kafkaTemplate.send(KafkaConfig.TOPIC_FRESHNESS_ALERT, String.valueOf(productId), event);
    }

    public void publishLowStock(Long productId, String productName, Integer currentQuantity) {
        log.info("📤 Событие: низкий остаток [{}], кол-во: {}", productName, currentQuantity);
        Map<String, Object> event = Map.of(
                "eventType", "LOW_STOCK",
                "productId", productId,
                "productName", productName,
                "currentQuantity", currentQuantity,
                "timestamp", LocalDateTime.now().toString()
        );
        kafkaTemplate.send(KafkaConfig.TOPIC_LOW_STOCK, String.valueOf(productId), event);
    }
}
