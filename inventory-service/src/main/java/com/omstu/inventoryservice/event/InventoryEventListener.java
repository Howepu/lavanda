package com.omstu.inventoryservice.event;

import com.omstu.inventoryservice.config.KafkaConfig;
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
public class InventoryEventListener {

    @KafkaListener(topics = KafkaConfig.TOPIC_ORDER_STATUS_CHANGED, groupId = KafkaConfig.GROUP_INVENTORY)
    public void onOrderStatusChanged(Map<String, Object> event) {
        log.info("📥 Получено событие: статус заказа изменён — orderNumber={}, newStatus={}",
                event.get("orderNumber"), event.get("newStatus"));
        // При статусе DELIVERED можно списывать сырьё со склада
    }
}
