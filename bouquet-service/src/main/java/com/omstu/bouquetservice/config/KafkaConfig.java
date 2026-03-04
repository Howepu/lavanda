package com.omstu.bouquetservice.config;

import org.apache.kafka.clients.admin.NewTopic;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.config.TopicBuilder;

/**
 * Конфигурация Apache Kafka для bouquet-service.
 *
 * Топики (bouquet-service публикует):
 * - lavanda.bouquet.assembled      → Букет собран (уведомление менеджера)
 * - lavanda.bouquet.status-changed → Статус букета изменился
 *
 * Подписки (bouquet-service слушает):
 * - lavanda.order.created   → Новый заказ (создать букет)
 * - lavanda.order.assigned  → Флорист назначен
 */
@Configuration
public class KafkaConfig {

    // ═══ Топики (bouquet-service публикует) ═══
    public static final String TOPIC_BOUQUET_ASSEMBLED = "lavanda.bouquet.assembled";
    public static final String TOPIC_BOUQUET_STATUS_CHANGED = "lavanda.bouquet.status-changed";

    // ═══ Топики (bouquet-service слушает) ═══
    public static final String TOPIC_ORDER_CREATED = "lavanda.order.created";
    public static final String TOPIC_ORDER_ASSIGNED = "lavanda.order.assigned";

    // ═══ Consumer Group ═══
    public static final String GROUP_BOUQUET = "bouquet-service-group";

    @Bean
    public NewTopic bouquetAssembledTopic() {
        return TopicBuilder.name(TOPIC_BOUQUET_ASSEMBLED).partitions(3).replicas(1).build();
    }

    @Bean
    public NewTopic bouquetStatusChangedTopic() {
        return TopicBuilder.name(TOPIC_BOUQUET_STATUS_CHANGED).partitions(3).replicas(1).build();
    }
}
