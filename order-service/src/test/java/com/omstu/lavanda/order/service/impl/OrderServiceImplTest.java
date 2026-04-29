package com.omstu.lavanda.order.service.impl;

import com.omstu.lavanda.order.model.Order;
import com.omstu.lavanda.order.model.OrderItem;
import com.omstu.lavanda.order.model.OrderStatus;
import com.omstu.lavanda.order.repository.OrderRepository;
import com.omstu.lavanda.order.service.OrderStatistics;
import com.omstu.lavanda.order.service.ProductionTaskService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit-тесты сервисного слоя OrderServiceImpl.
 * Используется Mockito для изоляции от базы данных.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("OrderServiceImpl — Unit-тесты")
class OrderServiceImplTest {

    @Mock
    private OrderRepository orderRepository;

    @Mock
    private ProductionTaskService productionTaskService;

    @InjectMocks
    private OrderServiceImpl orderService;

    private Order testOrder;
    private OrderItem testItem;

    @BeforeEach
    void setUp() {
        testItem = OrderItem.builder()
                .id(1L)
                .productId(100L)
                .productName("Роза красная")
                .productSku("ROSE-RED-001")
                .productType("FLOWER")
                .quantity(BigDecimal.valueOf(5))
                .unitOfMeasure("шт")
                .unitPrice(BigDecimal.valueOf(150.00))
                .totalPrice(BigDecimal.valueOf(750.00))
                .discountAmount(BigDecimal.ZERO)
                .isBouquetComponent(false)
                .build();

        testOrder = Order.builder()
                .id(1L)
                .orderNumber("LV-20260302-0001")
                .status(OrderStatus.NEW)
                .customerName("Иванов Иван")
                .customerPhone("+79001234567")
                .customerEmail("ivanov@mail.ru")
                .deliveryAddress("ул. Ленина, д. 10")
                .deliveryDate(LocalDateTime.now().plusDays(1))
                .totalAmount(BigDecimal.valueOf(750.00))
                .discountAmount(BigDecimal.ZERO)
                .finalAmount(BigDecimal.valueOf(750.00))
                .notes("Доставить утром")
                .paymentMethod("CARD")
                .paymentStatus("PENDING")
                .items(new ArrayList<>(List.of(testItem)))
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        testItem.setOrder(testOrder);
    }

    // === Создание заказа ===

    @Nested
    @DisplayName("createOrder — создание заказа")
    class CreateOrderTests {

        @Test
        @DisplayName("Должен создать заказ с номером и статусом NEW")
        void shouldCreateOrder_withGeneratedNumberAndNewStatus() {
            // given
            Order newOrder = Order.builder()
                    .customerName("Петров Петр")
                    .customerPhone("+79009876543")
                    .items(new ArrayList<>(List.of(testItem)))
                    .totalAmount(BigDecimal.ZERO)
                    .discountAmount(BigDecimal.ZERO)
                    .finalAmount(BigDecimal.ZERO)
                    .build();

            when(orderRepository.existsByOrderNumber(anyString())).thenReturn(false);
            when(orderRepository.save(any(Order.class))).thenAnswer(invocation -> {
                Order saved = invocation.getArgument(0);
                saved.setId(2L);
                return saved;
            });

            // when
            Order result = orderService.createOrder(newOrder);

            // then
            assertThat(result.getId()).isEqualTo(2L);
            assertThat(result.getOrderNumber()).startsWith("LV-");
            assertThat(result.getStatus()).isEqualTo(OrderStatus.NEW);
            verify(orderRepository).save(any(Order.class));
        }

        @Test
        @DisplayName("Должен сохранить существующий номер заказа, если указан")
        void shouldKeepExistingOrderNumber() {
            // given
            testOrder.setId(null);
            when(orderRepository.save(any(Order.class))).thenReturn(testOrder);

            // when
            Order result = orderService.createOrder(testOrder);

            // then
            assertThat(result.getOrderNumber()).isEqualTo("LV-20260302-0001");
        }
    }

    // === Получение заказов ===

    @Nested
    @DisplayName("getOrder — получение заказов")
    class GetOrderTests {

        @Test
        @DisplayName("Должен найти заказ по ID")
        void shouldFindOrderById() {
            // given
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when
            Optional<Order> result = orderService.getOrderById(1L);

            // then
            assertThat(result).isPresent();
            assertThat(result.get().getOrderNumber()).isEqualTo("LV-20260302-0001");
        }

        @Test
        @DisplayName("Должен вернуть empty для несуществующего ID")
        void shouldReturnEmpty_whenOrderNotFound() {
            // given
            when(orderRepository.findById(999L)).thenReturn(Optional.empty());

            // when
            Optional<Order> result = orderService.getOrderById(999L);

            // then
            assertThat(result).isEmpty();
        }

        @Test
        @DisplayName("Должен найти заказ по номеру")
        void shouldFindOrderByNumber() {
            // given
            when(orderRepository.findByOrderNumber("LV-20260302-0001"))
                    .thenReturn(Optional.of(testOrder));

            // when
            Optional<Order> result = orderService.getOrderByNumber("LV-20260302-0001");

            // then
            assertThat(result).isPresent();
            assertThat(result.get().getCustomerName()).isEqualTo("Иванов Иван");
        }

        @Test
        @DisplayName("Должен вернуть все заказы с пагинацией")
        void shouldReturnAllOrdersPaginated() {
            // given
            Pageable pageable = PageRequest.of(0, 10);
            Page<Order> page = new PageImpl<>(List.of(testOrder), pageable, 1);
            when(orderRepository.findAll(pageable)).thenReturn(page);

            // when
            Page<Order> result = orderService.getAllOrders(pageable);

            // then
            assertThat(result.getContent()).hasSize(1);
            assertThat(result.getTotalElements()).isEqualTo(1);
        }

        @Test
        @DisplayName("Должен найти заказы по статусу")
        void shouldFindOrdersByStatus() {
            // given
            when(orderRepository.findByStatus(OrderStatus.NEW))
                    .thenReturn(List.of(testOrder));

            // when
            List<Order> result = orderService.getOrdersByStatus(OrderStatus.NEW);

            // then
            assertThat(result).hasSize(1);
            assertThat(result.get(0).getStatus()).isEqualTo(OrderStatus.NEW);
        }

        @Test
        @DisplayName("Должен найти заказы клиента по телефону")
        void shouldFindOrdersByCustomerPhone() {
            // given
            when(orderRepository.findByCustomerPhoneOrderByCreatedAtDesc("+79001234567"))
                    .thenReturn(List.of(testOrder));

            // when
            List<Order> result = orderService.getOrdersByCustomerPhone("+79001234567");

            // then
            assertThat(result).hasSize(1);
            assertThat(result.get(0).getCustomerPhone()).isEqualTo("+79001234567");
        }
    }

    // === Обновление статуса заказа ===

    @Nested
    @DisplayName("updateOrderStatus — изменение статуса")
    class UpdateStatusTests {

        @Test
        @DisplayName("Должен изменить статус NEW → CONFIRMED")
        void shouldChangeStatus_fromNew_toConfirmed() {
            // given
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Order result = orderService.updateOrderStatus(1L, OrderStatus.CONFIRMED);

            // then
            assertThat(result.getStatus()).isEqualTo(OrderStatus.CONFIRMED);
        }

        @Test
        @DisplayName("Должен изменить статус CONFIRMED → IN_PROGRESS")
        void shouldChangeStatus_fromConfirmed_toInProgress() {
            // given
            testOrder.setStatus(OrderStatus.CONFIRMED);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Order result = orderService.updateOrderStatus(1L, OrderStatus.IN_PROGRESS);

            // then
            assertThat(result.getStatus()).isEqualTo(OrderStatus.IN_PROGRESS);
        }

        @Test
        @DisplayName("Должен бросить исключение при некорректном переходе DELIVERED → NEW")
        void shouldThrow_whenInvalidTransition() {
            // given
            testOrder.setStatus(OrderStatus.DELIVERED);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when / then
            assertThatThrownBy(() -> orderService.updateOrderStatus(1L, OrderStatus.NEW))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("Невозможно изменить статус");
        }

        @Test
        @DisplayName("Должен бросить исключение при изменении статуса отменённого заказа")
        void shouldThrow_whenCancelledOrderStatusChange() {
            // given
            testOrder.setStatus(OrderStatus.CANCELLED);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when / then
            assertThatThrownBy(() -> orderService.updateOrderStatus(1L, OrderStatus.CONFIRMED))
                    .isInstanceOf(RuntimeException.class);
        }

        @Test
        @DisplayName("Должен бросить исключение, если заказ не найден")
        void shouldThrow_whenOrderNotFoundForStatusUpdate() {
            // given
            when(orderRepository.findById(999L)).thenReturn(Optional.empty());

            // when / then
            assertThatThrownBy(() -> orderService.updateOrderStatus(999L, OrderStatus.CONFIRMED))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("Заказ не найден");
        }
    }

    // === Назначение флориста ===

    @Nested
    @DisplayName("assignFloristToOrder — назначение флориста")
    class AssignFloristTests {

        @Test
        @DisplayName("Должен назначить флориста и перевести в IN_PROGRESS")
        void shouldAssignFlorist_andSetInProgress() {
            // given
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Order result = orderService.assignFloristToOrder(1L, 42L);

            // then
            assertThat(result.getAssignedFloristId()).isEqualTo(42L);
            assertThat(result.getStatus()).isEqualTo(OrderStatus.IN_PROGRESS);
        }

        @Test
        @DisplayName("Не должен менять статус, если заказ уже IN_PROGRESS")
        void shouldNotChangeStatus_ifAlreadyInProgress() {
            // given
            testOrder.setStatus(OrderStatus.IN_PROGRESS);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Order result = orderService.assignFloristToOrder(1L, 42L);

            // then
            assertThat(result.getAssignedFloristId()).isEqualTo(42L);
            assertThat(result.getStatus()).isEqualTo(OrderStatus.IN_PROGRESS);
        }
    }

    // === Отмена заказа ===

    @Nested
    @DisplayName("cancelOrder — отмена заказа")
    class CancelOrderTests {

        @Test
        @DisplayName("Должен отменить заказ с причиной")
        void shouldCancelOrder_withReason() {
            // given
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Order result = orderService.cancelOrder(1L, "Клиент передумал");

            // then
            assertThat(result.getStatus()).isEqualTo(OrderStatus.CANCELLED);
            assertThat(result.getNotes()).contains("Причина отмены: Клиент передумал");
        }

        @Test
        @DisplayName("Нельзя отменить доставленный заказ")
        void shouldThrow_whenCancellingDeliveredOrder() {
            // given
            testOrder.setStatus(OrderStatus.DELIVERED);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when / then
            assertThatThrownBy(() -> orderService.cancelOrder(1L, "причина"))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("Нельзя отменить доставленный заказ");
        }
    }

    // === Удаление заказа ===

    @Nested
    @DisplayName("deleteOrder — удаление заказа")
    class DeleteOrderTests {

        @Test
        @DisplayName("Должен удалить отменённый заказ")
        void shouldDeleteCancelledOrder() {
            // given
            testOrder.setStatus(OrderStatus.CANCELLED);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when
            orderService.deleteOrder(1L);

            // then
            verify(orderRepository).delete(testOrder);
        }

        @Test
        @DisplayName("Должен удалить новый заказ")
        void shouldDeleteNewOrder() {
            // given
            testOrder.setStatus(OrderStatus.NEW);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when
            orderService.deleteOrder(1L);

            // then
            verify(orderRepository).delete(testOrder);
        }

        @Test
        @DisplayName("Нельзя удалить заказ в работе")
        void shouldThrow_whenDeletingInProgressOrder() {
            // given
            testOrder.setStatus(OrderStatus.IN_PROGRESS);
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));

            // when / then
            assertThatThrownBy(() -> orderService.deleteOrder(1L))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("Можно удалять только новые или отмененные заказы");
        }
    }

    // === Валидация переходов статусов ===

    @Nested
    @DisplayName("canChangeOrderStatus — валидация переходов статусов")
    class StatusTransitionTests {

        @Test
        @DisplayName("NEW → CONFIRMED: разрешено")
        void newToConfirmed_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.NEW, OrderStatus.CONFIRMED)).isTrue();
        }

        @Test
        @DisplayName("NEW → CANCELLED: разрешено")
        void newToCancelled_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.NEW, OrderStatus.CANCELLED)).isTrue();
        }

        @Test
        @DisplayName("NEW → IN_PROGRESS: запрещено")
        void newToInProgress_denied() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.NEW, OrderStatus.IN_PROGRESS)).isFalse();
        }

        @Test
        @DisplayName("CONFIRMED → IN_PROGRESS: разрешено")
        void confirmedToInProgress_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.CONFIRMED, OrderStatus.IN_PROGRESS)).isTrue();
        }

        @Test
        @DisplayName("IN_PROGRESS → READY: разрешено")
        void inProgressToReady_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.IN_PROGRESS, OrderStatus.READY)).isTrue();
        }

        @Test
        @DisplayName("READY → OUT_FOR_DELIVERY: разрешено")
        void readyToOutForDelivery_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.READY, OrderStatus.OUT_FOR_DELIVERY)).isTrue();
        }

        @Test
        @DisplayName("READY → DELIVERED: разрешено")
        void readyToDelivered_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.READY, OrderStatus.DELIVERED)).isTrue();
        }

        @Test
        @DisplayName("OUT_FOR_DELIVERY → DELIVERED: разрешено")
        void outForDeliveryToDelivered_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.OUT_FOR_DELIVERY, OrderStatus.DELIVERED)).isTrue();
        }

        @Test
        @DisplayName("DELIVERED → любой: запрещено")
        void deliveredToAny_denied() {
            for (OrderStatus status : OrderStatus.values()) {
                assertThat(orderService.canChangeOrderStatus(OrderStatus.DELIVERED, status)).isFalse();
            }
        }

        @Test
        @DisplayName("CANCELLED → любой: запрещено")
        void cancelledToAny_denied() {
            for (OrderStatus status : OrderStatus.values()) {
                assertThat(orderService.canChangeOrderStatus(OrderStatus.CANCELLED, status)).isFalse();
            }
        }

        @Test
        @DisplayName("RETURNED → CANCELLED: разрешено")
        void returnedToCancelled_allowed() {
            assertThat(orderService.canChangeOrderStatus(OrderStatus.RETURNED, OrderStatus.CANCELLED)).isTrue();
        }
    }

    // === Генерация номера заказа ===

    @Nested
    @DisplayName("generateOrderNumber — генерация номера")
    class GenerateOrderNumberTests {

        @Test
        @DisplayName("Должен генерировать номер в формате LV-YYYYMMDD-XXXX")
        void shouldGenerateCorrectFormat() {
            // given
            when(orderRepository.existsByOrderNumber(anyString())).thenReturn(false);

            // when
            String orderNumber = orderService.generateOrderNumber();

            // then
            assertThat(orderNumber).matches("LV-\\d{8}-\\d{4}");
        }

        @Test
        @DisplayName("Должен повторять генерацию при дубликате номера")
        void shouldRetryOnDuplicate() {
            // given
            when(orderRepository.existsByOrderNumber(anyString()))
                    .thenReturn(true)
                    .thenReturn(false);

            // when
            String orderNumber = orderService.generateOrderNumber();

            // then
            assertThat(orderNumber).matches("LV-\\d{8}-\\d{4}");
            verify(orderRepository, atLeast(2)).existsByOrderNumber(anyString());
        }
    }

    // === Поиск заказов ===

    @Nested
    @DisplayName("Прочие методы поиска")
    class SearchTests {

        @Test
        @DisplayName("Должен вернуть заказы за указанный период")
        void shouldReturnOrdersByDateRange() {
            // given
            LocalDateTime start = LocalDateTime.of(2026, 1, 1, 0, 0);
            LocalDateTime end = LocalDateTime.of(2026, 12, 31, 23, 59);
            when(orderRepository.findOrdersByDateRange(start, end))
                    .thenReturn(List.of(testOrder));

            // when
            List<Order> result = orderService.getOrdersByDateRange(start, end);

            // then
            assertThat(result).hasSize(1);
        }

        @Test
        @DisplayName("Должен вернуть заказы, требующие обработки")
        void shouldReturnOrdersRequiringProcessing() {
            // given
            when(orderRepository.findOrdersRequiringProcessing())
                    .thenReturn(List.of(testOrder));

            // when
            List<Order> result = orderService.getOrdersRequiringProcessing();

            // then
            assertThat(result).hasSize(1);
        }

        @Test
        @DisplayName("Должен вернуть активные заказы флориста")
        void shouldReturnActiveOrdersByFlorist() {
            // given
            when(orderRepository.findActiveOrdersByFlorist(42L))
                    .thenReturn(List.of(testOrder));

            // when
            List<Order> result = orderService.getActiveOrdersByFlorist(42L);

            // then
            assertThat(result).hasSize(1);
        }

        @Test
        @DisplayName("Должен вернуть результаты поиска с пагинацией")
        void shouldSearchOrders() {
            // given
            Pageable pageable = PageRequest.of(0, 10);
            Page<Order> page = new PageImpl<>(List.of(testOrder), pageable, 1);
            when(orderRepository.searchOrders("Иванов", pageable)).thenReturn(page);

            // when
            Page<Order> result = orderService.searchOrders("Иванов", pageable);

            // then
            assertThat(result.getContent()).hasSize(1);
        }
    }

    // === Пересчёт стоимости ===

    @Nested
    @DisplayName("recalculateOrderAmount — пересчёт стоимости")
    class RecalculateTests {

        @Test
        @DisplayName("Должен пересчитать стоимость заказа")
        void shouldRecalculateAmount() {
            // given
            when(orderRepository.findById(1L)).thenReturn(Optional.of(testOrder));
            when(orderRepository.save(any(Order.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Order result = orderService.recalculateOrderAmount(1L);

            // then
            assertThat(result).isNotNull();
            verify(orderRepository).save(any(Order.class));
        }

        @Test
        @DisplayName("Должен бросить исключение, если заказ не найден для пересчёта")
        void shouldThrow_whenOrderNotFoundForRecalculate() {
            // given
            when(orderRepository.findById(999L)).thenReturn(Optional.empty());

            // when / then
            assertThatThrownBy(() -> orderService.recalculateOrderAmount(999L))
                    .isInstanceOf(RuntimeException.class)
                    .hasMessageContaining("Заказ не найден");
        }
    }
}
