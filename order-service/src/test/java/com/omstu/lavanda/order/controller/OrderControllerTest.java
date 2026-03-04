package com.omstu.lavanda.order.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.omstu.lavanda.order.dto.*;
import com.omstu.lavanda.order.mapper.OrderMapper;
import com.omstu.lavanda.order.model.Order;
import com.omstu.lavanda.order.model.OrderItem;
import com.omstu.lavanda.order.model.OrderStatus;
import com.omstu.lavanda.order.service.OrderService;
import com.omstu.lavanda.order.service.OrderStatistics;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.hamcrest.Matchers.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Controller-тесты для OrderController через MockMvc.
 * Проверяют HTTP-уровень: маршрутизация, сериализация JSON, коды ответа, валидация.
 */
@WebMvcTest(OrderController.class)
@AutoConfigureMockMvc(addFilters = false)
@DisplayName("OrderController — MockMvc тесты")
class OrderControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private OrderService orderService;

    @MockitoBean
    private OrderMapper orderMapper;

    @MockitoBean
    private com.omstu.lavanda.order.security.JwtTokenProvider jwtTokenProvider;

    private Order testOrder;
    private OrderDto testOrderDto;
    private OrderItemDto testItemDto;

    @BeforeEach
    void setUp() {
        testItemDto = OrderItemDto.builder()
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

        testOrderDto = OrderDto.builder()
                .id(1L)
                .orderNumber("LV-20260302-0001")
                .status(OrderStatus.NEW)
                .customerName("Иванов Иван")
                .customerPhone("+79001234567")
                .customerEmail("ivanov@mail.ru")
                .deliveryAddress("ул. Ленина, д. 10")
                .totalAmount(BigDecimal.valueOf(750.00))
                .discountAmount(BigDecimal.ZERO)
                .finalAmount(BigDecimal.valueOf(750.00))
                .items(List.of(testItemDto))
                .createdAt(LocalDateTime.of(2026, 3, 2, 10, 0))
                .updatedAt(LocalDateTime.of(2026, 3, 2, 10, 0))
                .build();

        testOrder = Order.builder()
                .id(1L)
                .orderNumber("LV-20260302-0001")
                .status(OrderStatus.NEW)
                .customerName("Иванов Иван")
                .customerPhone("+79001234567")
                .totalAmount(BigDecimal.valueOf(750.00))
                .discountAmount(BigDecimal.ZERO)
                .finalAmount(BigDecimal.valueOf(750.00))
                .items(new ArrayList<>())
                .createdAt(LocalDateTime.of(2026, 3, 2, 10, 0))
                .updatedAt(LocalDateTime.of(2026, 3, 2, 10, 0))
                .build();
    }

    // === POST /api/orders ===

    @Nested
    @DisplayName("POST /api/orders — создание заказа")
    class CreateOrderTests {

        @Test
        @DisplayName("Должен создать заказ и вернуть 201")
        void shouldCreateOrder() throws Exception {
            // given
            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Иванов Иван")
                    .customerPhone("+79001234567")
                    .customerEmail("ivanov@mail.ru")
                    .items(List.of(CreateOrderItemRequest.builder()
                            .productId(100L)
                            .productName("Роза красная")
                            .quantity(BigDecimal.valueOf(5))
                            .unitOfMeasure("шт")
                            .unitPrice(BigDecimal.valueOf(150.00))
                            .build()))
                    .build();

            when(orderMapper.toEntity(any(CreateOrderRequest.class))).thenReturn(testOrder);
            when(orderService.createOrder(any(Order.class))).thenReturn(testOrder);
            when(orderMapper.toDto(any(Order.class))).thenReturn(testOrderDto);

            // when / then
            mockMvc.perform(post("/api/orders")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.orderNumber").value("LV-20260302-0001"))
                    .andExpect(jsonPath("$.customerName").value("Иванов Иван"))
                    .andExpect(jsonPath("$.status").value("NEW"));
        }

        @Test
        @DisplayName("Должен вернуть 400 при отсутствии имени клиента")
        void shouldReturn400_whenCustomerNameMissing() throws Exception {
            // given
            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerPhone("+79001234567")
                    .items(List.of(CreateOrderItemRequest.builder()
                            .productId(100L)
                            .productName("Роза")
                            .quantity(BigDecimal.valueOf(5))
                            .unitOfMeasure("шт")
                            .unitPrice(BigDecimal.valueOf(150.00))
                            .build()))
                    .build();

            // when / then
            mockMvc.perform(post("/api/orders")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest());
        }

        @Test
        @DisplayName("Должен вернуть 400 при пустом списке позиций")
        void shouldReturn400_whenItemsEmpty() throws Exception {
            // given
            CreateOrderRequest request = CreateOrderRequest.builder()
                    .customerName("Иванов Иван")
                    .items(List.of())
                    .build();

            // when / then
            mockMvc.perform(post("/api/orders")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isBadRequest());
        }
    }

    // === GET /api/orders/{id} ===

    @Nested
    @DisplayName("GET /api/orders/{id} — получение по ID")
    class GetByIdTests {

        @Test
        @DisplayName("Должен вернуть заказ по ID")
        void shouldReturnOrderById() throws Exception {
            // given
            when(orderService.getOrderById(1L)).thenReturn(Optional.of(testOrder));
            when(orderMapper.toDto(any(Order.class))).thenReturn(testOrderDto);

            // when / then
            mockMvc.perform(get("/api/orders/1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(1))
                    .andExpect(jsonPath("$.orderNumber").value("LV-20260302-0001"))
                    .andExpect(jsonPath("$.customerName").value("Иванов Иван"));
        }

        @Test
        @DisplayName("Должен вернуть 404 для несуществующего заказа")
        void shouldReturn404_whenNotFound() throws Exception {
            // given
            when(orderService.getOrderById(999L)).thenReturn(Optional.empty());

            // when / then
            mockMvc.perform(get("/api/orders/999"))
                    .andExpect(status().isNotFound());
        }
    }

    // === GET /api/orders — список с пагинацией ===

    @Nested
    @DisplayName("GET /api/orders — список заказов")
    class GetAllOrdersTests {

        @Test
        @DisplayName("Должен вернуть страницу заказов")
        void shouldReturnPagedOrders() throws Exception {
            // given
            Page<Order> page = new PageImpl<>(List.of(testOrder), PageRequest.of(0, 10), 1);
            when(orderService.getAllOrders(any())).thenReturn(page);
            when(orderMapper.toDto(any(Order.class))).thenReturn(testOrderDto);

            // when / then
            mockMvc.perform(get("/api/orders")
                            .param("page", "0")
                            .param("size", "10"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray())
                    .andExpect(jsonPath("$.content", hasSize(1)))
                    .andExpect(jsonPath("$.totalElements").value(1));
        }
    }

    // === PATCH /api/orders/{id}/status ===

    @Nested
    @DisplayName("PATCH /api/orders/{id}/status — изменение статуса")
    class UpdateStatusTests {

        @Test
        @DisplayName("Должен изменить статус заказа")
        void shouldUpdateStatus() throws Exception {
            // given
            UpdateOrderStatusRequest request = new UpdateOrderStatusRequest();
            request.setNewStatus(OrderStatus.CONFIRMED);

            Order updatedOrder = Order.builder()
                    .id(1L).orderNumber("LV-20260302-0001").status(OrderStatus.CONFIRMED)
                    .customerName("Иванов Иван").items(new ArrayList<>())
                    .totalAmount(BigDecimal.valueOf(750)).discountAmount(BigDecimal.ZERO)
                    .finalAmount(BigDecimal.valueOf(750))
                    .build();

            OrderDto updatedDto = OrderDto.builder()
                    .id(1L).orderNumber("LV-20260302-0001").status(OrderStatus.CONFIRMED)
                    .customerName("Иванов Иван").totalAmount(BigDecimal.valueOf(750))
                    .discountAmount(BigDecimal.ZERO).finalAmount(BigDecimal.valueOf(750))
                    .items(List.of(testItemDto))
                    .build();

            when(orderService.updateOrderStatus(1L, OrderStatus.CONFIRMED)).thenReturn(updatedOrder);
            when(orderMapper.toDto(any(Order.class))).thenReturn(updatedDto);

            // when / then
            mockMvc.perform(patch("/api/orders/1/status")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("CONFIRMED"));
        }
    }

    // === PATCH /api/orders/{id}/cancel ===

    @Nested
    @DisplayName("PATCH /api/orders/{id}/cancel — отмена заказа")
    class CancelOrderTests {

        @Test
        @DisplayName("Должен отменить заказ")
        void shouldCancelOrder() throws Exception {
            // given
            Order cancelledOrder = Order.builder()
                    .id(1L).orderNumber("LV-20260302-0001").status(OrderStatus.CANCELLED)
                    .customerName("Иванов Иван").items(new ArrayList<>())
                    .totalAmount(BigDecimal.valueOf(750)).discountAmount(BigDecimal.ZERO)
                    .finalAmount(BigDecimal.valueOf(750))
                    .build();

            OrderDto cancelledDto = OrderDto.builder()
                    .id(1L).orderNumber("LV-20260302-0001").status(OrderStatus.CANCELLED)
                    .customerName("Иванов Иван").totalAmount(BigDecimal.valueOf(750))
                    .discountAmount(BigDecimal.ZERO).finalAmount(BigDecimal.valueOf(750))
                    .items(List.of(testItemDto))
                    .build();

            when(orderService.cancelOrder(eq(1L), anyString())).thenReturn(cancelledOrder);
            when(orderMapper.toDto(any(Order.class))).thenReturn(cancelledDto);

            // when / then
            mockMvc.perform(patch("/api/orders/1/cancel")
                            .param("reason", "Клиент передумал"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("CANCELLED"));
        }
    }

    // === DELETE /api/orders/{id} ===

    @Nested
    @DisplayName("DELETE /api/orders/{id} — удаление заказа")
    class DeleteOrderTests {

        @Test
        @DisplayName("Должен удалить заказ и вернуть 204")
        void shouldDeleteOrder() throws Exception {
            // given
            doNothing().when(orderService).deleteOrder(1L);

            // when / then
            mockMvc.perform(delete("/api/orders/1"))
                    .andExpect(status().isNoContent());

            verify(orderService).deleteOrder(1L);
        }
    }

    // === GET /api/orders/statistics ===

    @Nested
    @DisplayName("GET /api/orders/statistics — статистика")
    class StatisticsTests {

        @Test
        @DisplayName("Должен вернуть статистику заказов")
        void shouldReturnStatistics() throws Exception {
            // given
            OrderStatistics stats = OrderStatistics.builder()
                    .totalOrders(100)
                    .todaysOrders(5)
                    .ordersRequiringProcessing(3)
                    .ordersInProgress(10)
                    .ordersReadyForDelivery(7)
                    .deliveredOrders(60)
                    .cancelledOrders(15)
                    .overdueOrders(2)
                    .totalRevenue(BigDecimal.valueOf(150000))
                    .todaysRevenue(BigDecimal.valueOf(7500))
                    .averageOrderValue(BigDecimal.valueOf(1500))
                    .ordersByStatus(Map.of("Новый", 5L, "Доставлен", 60L))
                    .conversionRate(60.0)
                    .build();

            OrderStatisticsDto statsDto = OrderStatisticsDto.builder()
                    .totalOrders(100)
                    .todaysOrders(5)
                    .ordersRequiringProcessing(3)
                    .ordersInProgress(10)
                    .ordersReadyForDelivery(7)
                    .deliveredOrders(60)
                    .cancelledOrders(15)
                    .overdueOrders(2)
                    .totalRevenue(BigDecimal.valueOf(150000))
                    .todaysRevenue(BigDecimal.valueOf(7500))
                    .averageOrderValue(BigDecimal.valueOf(1500))
                    .ordersByStatus(Map.of("Новый", 5L, "Доставлен", 60L))
                    .conversionRate(60.0)
                    .build();

            when(orderService.getOrderStatistics()).thenReturn(stats);
            when(orderMapper.toDto(any(OrderStatistics.class))).thenReturn(statsDto);

            // when / then
            mockMvc.perform(get("/api/orders/statistics"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.totalOrders").value(100))
                    .andExpect(jsonPath("$.todaysOrders").value(5))
                    .andExpect(jsonPath("$.deliveredOrders").value(60))
                    .andExpect(jsonPath("$.conversionRate").value(60.0));
        }
    }

    // === GET /api/orders/search ===

    @Nested
    @DisplayName("GET /api/orders/search — поиск")
    class SearchTests {

        @Test
        @DisplayName("Должен вернуть результаты поиска")
        void shouldReturnSearchResults() throws Exception {
            // given
            Page<Order> page = new PageImpl<>(List.of(testOrder), PageRequest.of(0, 10), 1);
            when(orderService.searchOrders(eq("Иванов"), any())).thenReturn(page);
            when(orderMapper.toDto(any(Order.class))).thenReturn(testOrderDto);

            // when / then
            mockMvc.perform(get("/api/orders/search")
                            .param("query", "Иванов"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content", hasSize(1)));
        }
    }
}
