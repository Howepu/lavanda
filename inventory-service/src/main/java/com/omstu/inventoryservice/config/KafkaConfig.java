package com.omstu.inventoryservice.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

/**
 * Конфигурация Apache Kafka для inventory-service.
 *
 * Топики (inventory-service публикует):
 * - lavanda.freshness.discount-applied → Автоскидка применена к товару
 * - lavanda.freshness.expired          → Товар истёк (списание)
 * - lavanda.freshness.alert            → Требуется скидка/свежесть ухудшилась
 * - lavanda.inventory.low-stock        → Критически низкий остаток
 *
 * Подписки (inventory-service слушает):
 * - lavanda.order.status-changed       → Обновить запасы при доставке
 */
@Configuration
public class KafkaConfig {

    // ═══ Топики (inventory-service публикует) ═══
    public static final String TOPIC_FRESHNESS_DISCOUNT = "lavanda.freshness.discount-applied";
    public static final String TOPIC_FRESHNESS_EXPIRED = "lavanda.freshness.expired";
    public static final String TOPIC_FRESHNESS_ALERT = "lavanda.freshness.alert";
    public static final String TOPIC_LOW_STOCK = "lavanda.inventory.low-stock";

    // ═══ Топики (inventory-service слушает) ═══
    public static final String TOPIC_ORDER_STATUS_CHANGED = "lavanda.order.status-changed";

    // ═══ Consumer Group ═══
    public static final String GROUP_INVENTORY = "inventory-service-group";

    @Bean
    public NewTopic freshnessDiscountTopic() {
        return TopicBuilder.name(TOPIC_FRESHNESS_DISCOUNT).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic freshnessExpiredTopic() {
        return TopicBuilder.name(TOPIC_FRESHNESS_EXPIRED).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic freshnessAlertTopic() {
        return TopicBuilder.name(TOPIC_FRESHNESS_ALERT).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic lowStockTopic() {
        return TopicBuilder.name(TOPIC_LOW_STOCK).partitions(3).replicas(1).build();
    }
}
