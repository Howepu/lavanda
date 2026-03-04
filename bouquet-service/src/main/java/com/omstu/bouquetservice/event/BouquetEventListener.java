package com.omstu.bouquetservice.event;

import com.omstu.bouquetservice.config.KafkaConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.stereotype.Component;

import java.util.Map;

/**
 * Слушатель событий из других сервисов (через Apache Kafka).
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BouquetEventListener {

    @KafkaListener(topics = KafkaConfig.TOPIC_ORDER_CREATED, groupId = KafkaConfig.GROUP_BOUQUET)
    public void onOrderCreated(Map<String, Object> event) {
        log.info("📥 Получено событие: новый заказ создан — orderNumber={}, customer={}",
                event.get("orderNumber"), event.get("customerName"));
    }

    @KafkaListener(topics = KafkaConfig.TOPIC_ORDER_ASSIGNED, groupId = KafkaConfig.GROUP_BOUQUET)
    public void onFloristAssigned(Map<String, Object> event) {
        log.info("📥 Получено событие: флорист назначен на заказ — orderId={}, floristId={}",
                event.get("orderId"), event.get("assignedFloristId"));
    }
}
