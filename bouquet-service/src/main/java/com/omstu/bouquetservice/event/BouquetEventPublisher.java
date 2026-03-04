package com.omstu.bouquetservice.event;

import com.omstu.bouquetservice.config.KafkaConfig;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.stereotype.Component;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * Публикатор событий букетов в Apache Kafka.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class BouquetEventPublisher {

    private final KafkaTemplate<String, Object> kafkaTemplate;

    public void publishBouquetAssembled(Long bouquetId, Long orderId, Long floristId, String bouquetName) {
        log.info("📤 Публикация события: букет собран [bouquetId={}, orderId={}]", bouquetId, orderId);
        Map<String, Object> event = Map.of(
                "eventType", "BOUQUET_ASSEMBLED",
                "bouquetId", bouquetId,
                "orderId", orderId != null ? orderId : 0,
                "floristId", floristId != null ? floristId : 0,
                "bouquetName", bouquetName != null ? bouquetName : "",
                "timestamp", LocalDateTime.now().toString()
        );
        kafkaTemplate.send(KafkaConfig.TOPIC_BOUQUET_ASSEMBLED, String.valueOf(bouquetId), event);
    }

    public void publishBouquetStatusChanged(Long bouquetId, String previousStatus, String newStatus) {
        log.info("📤 Публикация события: статус букета [{}] изменён {} → {}", bouquetId, previousStatus, newStatus);
        Map<String, Object> event = Map.of(
                "eventType", "BOUQUET_STATUS_CHANGED",
                "bouquetId", bouquetId,
                "previousStatus", previousStatus,
                "newStatus", newStatus,
                "timestamp", LocalDateTime.now().toString()
        );
        kafkaTemplate.send(KafkaConfig.TOPIC_BOUQUET_STATUS_CHANGED, String.valueOf(bouquetId), event);
    }
}
