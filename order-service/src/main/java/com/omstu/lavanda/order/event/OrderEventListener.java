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
}
