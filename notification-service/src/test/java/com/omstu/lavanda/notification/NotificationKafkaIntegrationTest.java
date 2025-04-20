package com.omstu.lavanda.notification;

import com.omstu.lavanda.notification.repository.NotificationRepository;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.KafkaContainer;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.utility.DockerImageName;

import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.fail;

@SpringBootTest
@Testcontainers
class NotificationKafkaIntegrationTest {

    @Container
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:15-alpine")
            .withDatabaseName("lavanda_notifications")
            .withUsername("lavanda_user")
            .withPassword("lavanda_password");

    @Container
    static final KafkaContainer KAFKA = new KafkaContainer(
            DockerImageName.parse("confluentinc/cp-kafka:7.5.2")
    );

    @DynamicPropertySource
    static void overrideProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", POSTGRES::getJdbcUrl);
        registry.add("spring.datasource.username", POSTGRES::getUsername);
        registry.add("spring.datasource.password", POSTGRES::getPassword);
        registry.add("spring.kafka.bootstrap-servers", KAFKA::getBootstrapServers);
        registry.add("spring.kafka.consumer.auto-offset-reset", () -> "earliest");
        registry.add("spring.liquibase.enabled", () -> "true");
    }

    @Autowired
    private KafkaTemplate<String, Object> kafkaTemplate;

    @Autowired
    private NotificationRepository notificationRepository;

    @AfterEach
    void cleanup() {
        notificationRepository.deleteAll();
    }

    @Test
    void orderReadyEvent_createsNotification() throws Exception {
        Map<String, Object> event = new HashMap<>();
        event.put("orderId", 101L);
        event.put("orderNumber", "ORD-101");
        event.put("previousStatus", "IN_PROGRESS");
        event.put("newStatus", "READY");
        event.put("timestamp", LocalDateTime.now().toString());

        kafkaTemplate.send("lavanda.order.status-changed", "101", event);

        awaitTemplate("ORDER_READY");
    }

    @Test
    void lowStockEvent_createsNotification() throws Exception {
        Map<String, Object> event = new HashMap<>();
        event.put("productId", 55L);
        event.put("productName", "Rose Ecuador");
        event.put("currentQuantity", 2);
        event.put("timestamp", LocalDateTime.now().toString());

        kafkaTemplate.send("lavanda.inventory.low-stock", "55", event);

        awaitTemplate("LOW_STOCK");
    }

    private void awaitTemplate(String templateCode) throws Exception {
        long deadline = System.currentTimeMillis() + 10000;
        while (System.currentTimeMillis() < deadline) {
            boolean found = notificationRepository.findAll().stream()
                    .anyMatch(n -> templateCode.equals(n.getTemplateCode()));
            if (found) {
                return;
            }
            Thread.sleep(200);
        }
        fail("Notification with template " + templateCode + " was not created in time");
    }
}
