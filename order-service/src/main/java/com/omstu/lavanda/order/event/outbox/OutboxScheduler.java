package com.omstu.lavanda.order.event.outbox;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

@Slf4j
@Component
@RequiredArgsConstructor
public class OutboxScheduler {

    private final OutboxEventRepository outboxEventRepository;
    private final KafkaTemplate<String, String> kafkaTemplate;

    @Scheduled(fixedDelay = 5000)
    @Transactional
    public void processOutboxEvents() {
        List<OutboxEvent> events = outboxEventRepository.findByProcessedFalseOrderByCreatedAtAsc();
        if (events.isEmpty()) {
            return;
        }

        log.info("Processing {} outbox events", events.size());
        for (OutboxEvent event : events) {
            try {
                kafkaTemplate.send(event.getTopic(), event.getAggregateId(), event.getPayload());
                event.setProcessed(true);
            } catch (Exception e) {
                log.error("Failed to send event {}", event.getId(), e);
            }
        }
        
        List<java.util.UUID> processedIds = events.stream()
                .filter(OutboxEvent::isProcessed)
                .map(OutboxEvent::getId)
                .toList();

        if (!processedIds.isEmpty()) {
            outboxEventRepository.markAsProcessed(processedIds);
        }
    }
}