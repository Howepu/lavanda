package com.omstu.lavanda.order.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

/**
 * Конфигурация Apache Kafka для order-service.
 *
 * Топики (order-service публикует):
 * - lavanda.order.created        → Новый заказ создан
 * - lavanda.order.status-changed → Статус заказа изменён
 * - lavanda.order.cancelled      → Заказ отменён
 * - lavanda.order.assigned       → Флорист назначен
 *
 * Подписки (order-service слушает):
 * - lavanda.bouquet.assembled         → Букет собран
 * - lavanda.freshness.discount-applied → Автоскидка применена
 */
@Configuration
public class KafkaConfig {

    // ═══ Топики (order-service публикует) ═══
    public static final String TOPIC_ORDER_CREATED = "lavanda.order.created";
    public static final String TOPIC_ORDER_STATUS_CHANGED = "lavanda.order.status-changed";
    public static final String TOPIC_ORDER_CANCELLED = "lavanda.order.cancelled";
    public static final String TOPIC_ORDER_ASSIGNED = "lavanda.order.assigned";

    // ═══ Топики (order-service слушает) ═══
    public static final String TOPIC_BOUQUET_ASSEMBLED = "lavanda.bouquet.assembled";
    public static final String TOPIC_FRESHNESS_DISCOUNT = "lavanda.freshness.discount-applied";

    // ═══ Consumer Group ═══
    public static final String GROUP_ORDER = "order-service-group";

    @Bean
    public NewTopic orderCreatedTopic() {
        return TopicBuilder.name(TOPIC_ORDER_CREATED).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic orderStatusChangedTopic() {
        return TopicBuilder.name(TOPIC_ORDER_STATUS_CHANGED).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic orderCancelledTopic() {
        return TopicBuilder.name(TOPIC_ORDER_CANCELLED).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic orderAssignedTopic() {
        return TopicBuilder.name(TOPIC_ORDER_ASSIGNED).partitions(3).replicas(1).build();
    }
}
