package com.omstu.lavanda.order.event;

import com.omstu.lavanda.order.config.KafkaConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Слушатель событий из других сервисов (через Apache Kafka).
 * - lavanda.bouquet.assembled → букет собран, можно обновить статус заказа
 * - lavanda.freshness.discount-applied → применена скидка на товар по свежести
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class OrderEventListener {

    private final WebSocketNotificationService wsNotificationService;

    @KafkaListener(topics = KafkaConfig.TOPIC_BOUQUET_ASSEMBLED, groupId = KafkaConfig.GROUP_ORDER)
    public void onBouquetAssembled(Map<String, Object> event) {
        log.info("📥 Получено событие: букет собран — orderId={}, bouquetId={}",
                event.get("orderId"), event.get("bouquetId"));
        // В будущем можно автоматически менять статус заказа на READY
    }

    @KafkaListener(topics = KafkaConfig.TOPIC_FRESHNESS_DISCOUNT, groupId = KafkaConfig.GROUP_ORDER)
    public void onFreshnessDiscountApplied(Map<String, Object> event) {
        log.info("📥 Получено событие: автоскидка применена — productId={}, discount={}%",
                event.get("productId"), event.get("discountPercentage"));
    }

    @KafkaListener(topics = KafkaConfig.TOPIC_FRESHNESS_EXPIRED, groupId = KafkaConfig.GROUP_ORDER)
    public void onFreshnessExpired(Map<String, Object> event) {
        Long productId = toLong(event.get("productId"));
        String productName = stringValue(event.get("productName"), "Партия просрочена");
        Integer quantity = toInteger(event.get("quantity"));

        log.info("📥 Получено событие: партия просрочена — productId={}, quantity={}", productId, quantity);
        wsNotificationService.sendNotification(
                "FRESHNESS_EXPIRED",
                "Партия просрочена",
                String.format("%s: %s шт. требуют списания", productName, quantity != null ? quantity : 0),
                "error",
                "product",
                productId
        );
    }

            @KafkaListener(topics = KafkaConfig.TOPIC_FRESHNESS_ALERT, groupId = KafkaConfig.GROUP_ORDER)
            public void onFreshnessAlert(Map<String, Object> event) {
            Long productId = toLong(event.get("productId"));
            String productName = stringValue(event.get("productName"), "Партия теряет свежесть");
            String freshnessStatus = stringValue(event.get("freshnessStatus"), "CRITICAL");
            Integer quantity = toInteger(event.get("quantity"));

            log.info("📥 Получено событие: ухудшение свежести — productId={}, status={}, quantity={}",
                productId, freshnessStatus, quantity);
            wsNotificationService.sendNotification(
                "FRESHNESS_ALERT",
                "Снижается свежесть партии",
                String.format("%s: статус %s, %s шт. требуют скидки",
                    productName, freshnessStatus, quantity != null ? quantity : 0),
                "warning",
                "product",
                productId
            );
            }

    @KafkaListener(topics = KafkaConfig.TOPIC_LOW_STOCK, groupId = KafkaConfig.GROUP_ORDER)
    public void onLowStock(Map<String, Object> event) {
        Long productId = toLong(event.get("productId"));
        String productName = stringValue(event.get("productName"), "Низкий остаток");
        Integer currentQuantity = toInteger(event.get("currentQuantity"));

        log.info("📥 Получено событие: низкий остаток — productId={}, currentQuantity={}", productId, currentQuantity);
        wsNotificationService.sendNotification(
                "LOW_STOCK",
                "Низкий остаток на складе",
                String.format("%s: осталось %s шт.", productName, currentQuantity != null ? currentQuantity : 0),
                "warning",
                "product",
                productId
        );
    }

    private Long toLong(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return number.longValue();
        }
        try {
            return Long.valueOf(String.valueOf(value));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private Integer toInteger(Object value) {
        if (value == null) {
            return null;
        }
        if (value instanceof Number number) {
            return number.intValue();
        }
        try {
            return Integer.valueOf(String.valueOf(value));
        } catch (NumberFormatException ex) {
            return null;
        }
    }

    private String stringValue(Object value, String fallback) {
        return value != null ? String.valueOf(value) : fallback;
    }
}
