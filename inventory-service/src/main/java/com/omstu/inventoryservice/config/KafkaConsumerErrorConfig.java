package com.omstu.inventoryservice.config;

import org.apache.kafka.common.TopicPartition;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.kafka.listener.CommonErrorHandler;
import org.springframework.kafka.listener.DeadLetterPublishingRecoverer;
import org.springframework.kafka.listener.DefaultErrorHandler;
import org.springframework.util.backoff.FixedBackOff;

/**
 * Обработчик ошибок для Kafka-потребителей.
 *
 * <p>Сообщения, которые не удалось десериализовать или обработать, публикуются
 * в DLT-топик с именем {@code <original-topic>.DLT} и пропускаются без ретраев,
 * чтобы не блокировать основной поток событий.</p>
 *
 * <p>Используется автоконфигурируемый Spring Boot-ом {@link KafkaTemplate} —
 * отдельный producer-фабрики не создаётся, чтобы не конфликтовать с паблишерами
 * сервиса.</p>
 */
@Configuration
public class KafkaConsumerErrorConfig {

    @Bean
    public CommonErrorHandler kafkaErrorHandler(KafkaTemplate<?, ?> kafkaTemplate) {
        DeadLetterPublishingRecoverer recoverer = new DeadLetterPublishingRecoverer(
                kafkaTemplate,
                (record, exception) -> new TopicPartition(record.topic() + ".DLT", record.partition())
        );

        // Без ретраев: любое исключение сразу отправляется в DLT.
        // DeserializationException по умолчанию считается non-retryable у DefaultErrorHandler.
        return new DefaultErrorHandler(recoverer, new FixedBackOff(0L, 0L));
    }
}
