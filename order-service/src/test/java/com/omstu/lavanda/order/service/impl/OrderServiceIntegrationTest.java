package com.omstu.lavanda.order.service.impl;

import com.omstu.lavanda.order.model.Order;
import com.omstu.lavanda.order.model.OrderItem;
import com.omstu.lavanda.order.model.OrderStatus;
import com.omstu.lavanda.order.repository.OrderRepository;
import com.omstu.lavanda.order.service.OrderService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;

/**
 * Интеграционные тесты OrderService с реальной базой данных (Testcontainers).
 * Проверяет корректность работы JPA, Liquibase-миграций и транзакций.
 */
@SpringBootTest
@Testcontainers
@DisplayName("OrderService — Интеграционные тесты (Testcontainers)")
class OrderServiceIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine")
            .withDatabaseName("lavanda_orders_test")
            .withUsername("test_user")
            .withPassword("test_password");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", postgres::getJdbcUrl);
        registry.add("spring.datasource.username", postgres::getUsername);
        registry.add("spring.datasource.password", postgres::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "none");
        registry.add("spring.liquibase.enabled", () -> "true");
    }

    @Autowired
    private OrderService orderService;

    @Autowired
    private OrderRepository orderRepository;

    @BeforeEach
    void cleanDatabase() {
        orderRepository.deleteAll();
    }

    private Order createTestOrder(String customerName) {
        OrderItem item = OrderItem.builder()
                .productId(1L)
                .productName("Роза красная")
                .productSku("ROSE-RED-001")
                .productType("FLOWER")
                .quantity(BigDecimal.valueOf(10))
                .unitOfMeasure("шт")
                .unitPrice(BigDecimal.valueOf(200.00))
                .totalPrice(BigDecimal.valueOf(2000.00))
                .discountAmount(BigDecimal.ZERO)
                .isBouquetComponent(false)
                .build();

        Order order = Order.builder()
                .customerName(customerName)
                .customerPhone("+79001234567")
                .customerEmail("test@mail.ru")
                .deliveryAddress("ул. Тестовая, д. 1")
                .deliveryDate(LocalDateTime.now().plusDays(1))
                .totalAmount(BigDecimal.ZERO)
                .discountAmount(BigDecimal.ZERO)
                .finalAmount(BigDecimal.ZERO)
                .paymentMethod("CARD")
                .notes("Тестовый заказ")
                .items(new ArrayList<>())
                .build();

        order.addItem(item);
        return order;
    }

    @Test
    @DisplayName("Должен создать заказ и сохранить в БД")
    void shouldCreateOrderAndPersist() {
        // given
        Order order = createTestOrder("Тестов Тест");

        // when
        Order saved = orderService.createOrder(order);

        // then
        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getOrderNumber()).startsWith("LV-");
        assertThat(saved.getStatus()).isEqualTo(OrderStatus.NEW);
        assertThat(saved.getCustomerName()).isEqualTo("Тестов Тест");

        // verify persisted
        Optional<Order> fromDb = orderService.getOrderById(saved.getId());
        assertThat(fromDb).isPresent();
        assertThat(fromDb.get().getOrderNumber()).isEqualTo(saved.getOrderNumber());
    }

    @Test
    @DisplayName("Должен найти заказ по номеру после создания")
    void shouldFindByOrderNumber() {
        // given
        Order order = createTestOrder("Поиск по номеру");
        Order saved = orderService.createOrder(order);

        // when
        Optional<Order> found = orderService.getOrderByNumber(saved.getOrderNumber());

        // then
        assertThat(found).isPresent();
        assertThat(found.get().getCustomerName()).isEqualTo("Поиск по номеру");
    }

    @Test
    @DisplayName("Полный жизненный цикл заказа: NEW → CONFIRMED → IN_PROGRESS → READY → DELIVERED")
    void shouldHandleFullOrderLifecycle() {
        // given
        Order created = orderService.createOrder(createTestOrder("Жизненный цикл"));
        assertThat(created.getStatus()).isEqualTo(OrderStatus.NEW);

        // NEW → CONFIRMED
        Order confirmed = orderService.updateOrderStatus(created.getId(), OrderStatus.CONFIRMED);
        assertThat(confirmed.getStatus()).isEqualTo(OrderStatus.CONFIRMED);

        // CONFIRMED → IN_PROGRESS
        Order inProgress = orderService.updateOrderStatus(created.getId(), OrderStatus.IN_PROGRESS);
        assertThat(inProgress.getStatus()).isEqualTo(OrderStatus.IN_PROGRESS);

        // IN_PROGRESS → READY
        Order ready = orderService.updateOrderStatus(created.getId(), OrderStatus.READY);
        assertThat(ready.getStatus()).isEqualTo(OrderStatus.READY);

        // READY → DELIVERED
        Order delivered = orderService.updateOrderStatus(created.getId(), OrderStatus.DELIVERED);
        assertThat(delivered.getStatus()).isEqualTo(OrderStatus.DELIVERED);
    }

    @Test
    @DisplayName("Должен назначить флориста и найти его активные заказы")
    void shouldAssignFloristAndFindActiveOrders() {
        // given
        Order order = orderService.createOrder(createTestOrder("Заказ для флориста"));

        // when
        Order assigned = orderService.assignFloristToOrder(order.getId(), 42L);

        // then
        assertThat(assigned.getAssignedFloristId()).isEqualTo(42L);
        assertThat(assigned.getStatus()).isEqualTo(OrderStatus.IN_PROGRESS);

        List<Order> activeOrders = orderService.getActiveOrdersByFlorist(42L);
        assertThat(activeOrders).hasSize(1);
    }

    @Test
    @DisplayName("Должен отменить заказ и удалить его")
    void shouldCancelAndDeleteOrder() {
        // given
        Order order = orderService.createOrder(createTestOrder("Удаляемый заказ"));

        // when
        Order cancelled = orderService.cancelOrder(order.getId(), "Тестовая отмена");
        assertThat(cancelled.getStatus()).isEqualTo(OrderStatus.CANCELLED);

        orderService.deleteOrder(order.getId());

        // then
        Optional<Order> found = orderService.getOrderById(order.getId());
        assertThat(found).isEmpty();
    }

    @Test
    @DisplayName("Должен корректно искать заказы по имени клиента")
    void shouldSearchByCustomerName() {
        // given
        orderService.createOrder(createTestOrder("Иванов Иван Иванович"));
        orderService.createOrder(createTestOrder("Петров Пётр Петрович"));

        // when
        var result = orderService.searchOrders("Иванов",
                org.springframework.data.domain.PageRequest.of(0, 10));

        // then
        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getCustomerName()).isEqualTo("Иванов Иван Иванович");
    }

    @Test
    @DisplayName("Должен вернуть статистику заказов")
    void shouldReturnOrderStatistics() {
        // given
        orderService.createOrder(createTestOrder("Статистика 1"));
        orderService.createOrder(createTestOrder("Статистика 2"));
        Order third = orderService.createOrder(createTestOrder("Статистика 3"));
        orderService.cancelOrder(third.getId(), "Тест");

        // when
        var stats = orderService.getOrderStatistics();

        // then
        assertThat(stats).isNotNull();
        assertThat(stats.getTotalOrders()).isGreaterThanOrEqualTo(3);
    }

    @Test
    @DisplayName("Должен пересчитать стоимость заказа")
    void shouldRecalculateOrderAmount() {
        // given
        Order order = orderService.createOrder(createTestOrder("Пересчёт"));

        // when
        Order recalculated = orderService.recalculateOrderAmount(order.getId());

        // then
        assertThat(recalculated.getTotalAmount()).isNotNull();
        assertThat(recalculated.getFinalAmount()).isNotNull();
    }

    @Test
    @DisplayName("Должен генерировать уникальные номера заказов")
    void shouldGenerateUniqueOrderNumbers() {
        // when
        String number1 = orderService.generateOrderNumber();
        String number2 = orderService.generateOrderNumber();

        // then
        assertThat(number1).isNotEqualTo(number2);
        assertThat(number1).matches("LV-\\d{8}-\\d{4}");
        assertThat(number2).matches("LV-\\d{8}-\\d{4}");
    }
}
