package com.omstu.lavanda.discount.controller;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.fasterxml.jackson.datatype.jsr310.JavaTimeModule;
import com.omstu.lavanda.discount.dto.*;
import com.omstu.lavanda.discount.mapper.DiscountMapper;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountType;
import com.omstu.lavanda.discount.service.DiscountService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Nested;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.data.domain.*;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

/**
 * Тесты контроллера DiscountController с использованием MockMvc.
 * Проверяет HTTP-слой: статус-коды, сериализацию/десериализацию, маршрутизацию.
 */
@WebMvcTest(DiscountController.class)
@AutoConfigureMockMvc(addFilters = false)
class DiscountControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private DiscountService discountService;

    @MockitoBean
    private DiscountMapper discountMapper;

    @MockitoBean
    private com.omstu.lavanda.discount.security.JwtTokenProvider jwtTokenProvider;

    private ObjectMapper objectMapper;

    private Discount sampleDiscount;
    private DiscountDto sampleDto;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        objectMapper.registerModule(new JavaTimeModule());

        sampleDiscount = Discount.builder()
                .id(1L)
                .name("Летняя скидка")
                .promoCode("SUMMER2025")
                .discountType(DiscountType.PERCENTAGE)
                .discountValue(new BigDecimal("15.00"))
                .startDate(LocalDate.of(2025, 6, 1))
                .endDate(LocalDate.of(2025, 8, 31))
                .status(DiscountStatus.ACTIVE)
                .usageCount(0)
                .usageLimit(100)
                .description("Летняя акция")
                .minOrderAmount(new BigDecimal("500.00"))
                .maxDiscountAmount(new BigDecimal("1000.00"))
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();

        sampleDto = DiscountDto.builder()
                .id(1L)
                .name("Летняя скидка")
                .promoCode("SUMMER2025")
                .discountType(DiscountType.PERCENTAGE)
                .discountValue(new BigDecimal("15.00"))
                .startDate(LocalDate.of(2025, 6, 1))
                .endDate(LocalDate.of(2025, 8, 31))
                .status(DiscountStatus.ACTIVE)
                .usageCount(0)
                .usageLimit(100)
                .description("Летняя акция")
                .minOrderAmount(new BigDecimal("500.00"))
                .maxDiscountAmount(new BigDecimal("1000.00"))
                .createdAt(LocalDateTime.now())
                .updatedAt(LocalDateTime.now())
                .build();
    }

    // ==================== Создание скидки ====================

    @Nested
    @DisplayName("POST /api/discounts — Создание скидки")
    class CreateDiscount {

        @Test
        @DisplayName("Создание валидной скидки — 201 CREATED")
        void createDiscount_valid_returns201() throws Exception {
            CreateDiscountRequest request = CreateDiscountRequest.builder()
                    .name("Летняя скидка")
                    .promoCode("SUMMER2025")
                    .discountType(DiscountType.PERCENTAGE)
                    .discountValue(new BigDecimal("15.00"))
                    .startDate(LocalDate.of(2025, 6, 1))
                    .endDate(LocalDate.of(2025, 8, 31))
                    .activateImmediately(true)
                    .build();

            when(discountMapper.toEntity(any(CreateDiscountRequest.class))).thenReturn(sampleDiscount);
            when(discountService.createDiscount(any(Discount.class))).thenReturn(sampleDiscount);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(sampleDto);

            mockMvc.perform(post("/api/discounts")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isCreated())
                    .andExpect(jsonPath("$.id").value(1))
                    .andExpect(jsonPath("$.name").value("Летняя скидка"))
                    .andExpect(jsonPath("$.promoCode").value("SUMMER2025"))
                    .andExpect(jsonPath("$.discountType").value("PERCENTAGE"))
                    .andExpect(jsonPath("$.status").value("ACTIVE"));

            verify(discountService).createDiscount(any(Discount.class));
        }

        @Test
        @DisplayName("Создание скидки с невалидным телом — 400 BAD REQUEST")
        void createDiscount_invalidBody_returns400() throws Exception {
            // Пустой промокод и отсутствие обязательных полей
            String invalidJson = """
                    {
                        "name": "",
                        "promoCode": "",
                        "discountValue": null
                    }
                    """;

            mockMvc.perform(post("/api/discounts")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidJson))
                    .andExpect(status().isBadRequest());

            verify(discountService, never()).createDiscount(any());
        }
    }

    // ==================== Получение по ID ====================

    @Nested
    @DisplayName("GET /api/discounts/{id} — Получение по ID")
    class GetById {

        @Test
        @DisplayName("Скидка найдена — 200 OK")
        void getById_found_returns200() throws Exception {
            when(discountService.getDiscountById(1L)).thenReturn(Optional.of(sampleDiscount));
            when(discountMapper.toDto(sampleDiscount)).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts/1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.id").value(1))
                    .andExpect(jsonPath("$.promoCode").value("SUMMER2025"));
        }

        @Test
        @DisplayName("Скидка не найдена — 404 NOT FOUND")
        void getById_notFound_returns404() throws Exception {
            when(discountService.getDiscountById(999L)).thenReturn(Optional.empty());

            mockMvc.perform(get("/api/discounts/999"))
                    .andExpect(status().isNotFound());
        }
    }

    // ==================== Получение по промокоду ====================

    @Nested
    @DisplayName("GET /api/discounts/promo/{promoCode} — Получение по промокоду")
    class GetByPromoCode {

        @Test
        @DisplayName("Промокод найден — 200 OK")
        void getByPromoCode_found_returns200() throws Exception {
            when(discountService.getDiscountByPromoCode("SUMMER2025")).thenReturn(Optional.of(sampleDiscount));
            when(discountMapper.toDto(sampleDiscount)).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts/promo/SUMMER2025"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.promoCode").value("SUMMER2025"))
                    .andExpect(jsonPath("$.name").value("Летняя скидка"));
        }

        @Test
        @DisplayName("Промокод не найден — 404 NOT FOUND")
        void getByPromoCode_notFound_returns404() throws Exception {
            when(discountService.getDiscountByPromoCode("UNKNOWN")).thenReturn(Optional.empty());

            mockMvc.perform(get("/api/discounts/promo/UNKNOWN"))
                    .andExpect(status().isNotFound());
        }
    }

    // ==================== Пагинированные списки ====================

    @Nested
    @DisplayName("GET /api/discounts — Пагинированные списки")
    class PaginatedLists {

        @Test
        @DisplayName("Все скидки с пагинацией — 200 OK")
        void getAllDiscounts_returns200() throws Exception {
            Page<Discount> page = new PageImpl<>(List.of(sampleDiscount), PageRequest.of(0, 20), 1);
            when(discountService.getAllDiscounts(any(Pageable.class))).thenReturn(page);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts")
                            .param("page", "0")
                            .param("size", "20")
                            .param("sortBy", "createdAt")
                            .param("sortDir", "desc"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray())
                    .andExpect(jsonPath("$.content[0].promoCode").value("SUMMER2025"))
                    .andExpect(jsonPath("$.totalElements").value(1));
        }

        @Test
        @DisplayName("Активные скидки — 200 OK")
        void getActiveDiscounts_returns200() throws Exception {
            Page<Discount> page = new PageImpl<>(List.of(sampleDiscount));
            when(discountService.getActiveDiscounts(any(Pageable.class))).thenReturn(page);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts/active"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray());
        }

        @Test
        @DisplayName("Запланированные скидки — 200 OK")
        void getScheduledDiscounts_returns200() throws Exception {
            Page<Discount> page = new PageImpl<>(List.of(sampleDiscount));
            when(discountService.getScheduledDiscounts(any(Pageable.class))).thenReturn(page);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts/scheduled"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray());
        }

        @Test
        @DisplayName("Завершённые скидки — 200 OK")
        void getExpiredDiscounts_returns200() throws Exception {
            Page<Discount> page = new PageImpl<>(List.of(sampleDiscount));
            when(discountService.getExpiredDiscounts(any(Pageable.class))).thenReturn(page);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts/expired"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray());
        }
    }

    // ==================== Скидки по статусу ====================

    @Nested
    @DisplayName("GET /api/discounts/status/{status} — По статусу")
    class GetByStatus {

        @Test
        @DisplayName("Скидки по статусу ACTIVE — 200 OK")
        void getByStatus_active_returns200() throws Exception {
            when(discountService.getDiscountsByStatus(DiscountStatus.ACTIVE)).thenReturn(List.of(sampleDiscount));
            when(discountMapper.toDtoList(anyList())).thenReturn(List.of(sampleDto));

            mockMvc.perform(get("/api/discounts/status/ACTIVE"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$").isArray())
                    .andExpect(jsonPath("$[0].status").value("ACTIVE"));
        }
    }

    // ==================== Обновление скидки ====================

    @Nested
    @DisplayName("PUT /api/discounts/{id} — Обновление")
    class UpdateDiscount {

        @Test
        @DisplayName("Обновление существующей скидки — 200 OK")
        void updateDiscount_found_returns200() throws Exception {
            UpdateDiscountRequest request = UpdateDiscountRequest.builder()
                    .name("Обновлённая скидка")
                    .discountValue(new BigDecimal("20.00"))
                    .build();

            DiscountDto updatedDto = DiscountDto.builder()
                    .id(1L)
                    .name("Обновлённая скидка")
                    .promoCode("SUMMER2025")
                    .discountType(DiscountType.PERCENTAGE)
                    .discountValue(new BigDecimal("20.00"))
                    .startDate(LocalDate.of(2025, 6, 1))
                    .endDate(LocalDate.of(2025, 8, 31))
                    .status(DiscountStatus.ACTIVE)
                    .build();

            when(discountService.getDiscountById(1L)).thenReturn(Optional.of(sampleDiscount));
            doNothing().when(discountMapper).updateEntity(any(Discount.class), any(UpdateDiscountRequest.class));
            when(discountService.updateDiscount(any(Discount.class))).thenReturn(sampleDiscount);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(updatedDto);

            mockMvc.perform(put("/api/discounts/1")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.name").value("Обновлённая скидка"))
                    .andExpect(jsonPath("$.discountValue").value(20.00));
        }

        @Test
        @DisplayName("Обновление несуществующей скидки — 404 NOT FOUND")
        void updateDiscount_notFound_returns404() throws Exception {
            UpdateDiscountRequest request = UpdateDiscountRequest.builder()
                    .name("Обновлённая скидка")
                    .build();

            when(discountService.getDiscountById(999L)).thenReturn(Optional.empty());

            mockMvc.perform(put("/api/discounts/999")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isNotFound());
        }
    }

    // ==================== Управление статусом ====================

    @Nested
    @DisplayName("PATCH /api/discounts/{id}/* — Управление статусом")
    class StatusManagement {

        @Test
        @DisplayName("Активация скидки — 200 OK")
        void activateDiscount_returns200() throws Exception {
            Discount activated = Discount.builder()
                    .id(1L).name("Летняя скидка").promoCode("SUMMER2025")
                    .status(DiscountStatus.ACTIVE).build();
            DiscountDto activatedDto = DiscountDto.builder()
                    .id(1L).name("Летняя скидка").promoCode("SUMMER2025")
                    .status(DiscountStatus.ACTIVE).build();

            when(discountService.activateDiscount(1L)).thenReturn(activated);
            when(discountMapper.toDto(activated)).thenReturn(activatedDto);

            mockMvc.perform(patch("/api/discounts/1/activate"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("ACTIVE"));
        }

        @Test
        @DisplayName("Приостановка скидки — 200 OK")
        void pauseDiscount_returns200() throws Exception {
            Discount paused = Discount.builder()
                    .id(1L).name("Летняя скидка").promoCode("SUMMER2025")
                    .status(DiscountStatus.PAUSED).build();
            DiscountDto pausedDto = DiscountDto.builder()
                    .id(1L).name("Летняя скидка").promoCode("SUMMER2025")
                    .status(DiscountStatus.PAUSED).build();

            when(discountService.pauseDiscount(1L)).thenReturn(paused);
            when(discountMapper.toDto(paused)).thenReturn(pausedDto);

            mockMvc.perform(patch("/api/discounts/1/pause"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("PAUSED"));
        }

        @Test
        @DisplayName("Изменение статуса скидки — 200 OK")
        void updateStatus_returns200() throws Exception {
            Discount expired = Discount.builder()
                    .id(1L).name("Летняя скидка").promoCode("SUMMER2025")
                    .status(DiscountStatus.EXPIRED).build();
            DiscountDto expiredDto = DiscountDto.builder()
                    .id(1L).name("Летняя скидка").promoCode("SUMMER2025")
                    .status(DiscountStatus.EXPIRED).build();

            when(discountService.updateDiscountStatus(1L, DiscountStatus.EXPIRED)).thenReturn(expired);
            when(discountMapper.toDto(expired)).thenReturn(expiredDto);

            mockMvc.perform(patch("/api/discounts/1/status")
                            .param("status", "EXPIRED"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.status").value("EXPIRED"));
        }
    }

    // ==================== Удаление скидки ====================

    @Nested
    @DisplayName("DELETE /api/discounts/{id} — Удаление")
    class DeleteDiscount {

        @Test
        @DisplayName("Удаление скидки — 204 NO CONTENT")
        void deleteDiscount_returns204() throws Exception {
            doNothing().when(discountService).deleteDiscount(1L);

            mockMvc.perform(delete("/api/discounts/1"))
                    .andExpect(status().isNoContent());

            verify(discountService).deleteDiscount(1L);
        }
    }

    // ==================== Применение промокода ====================

    @Nested
    @DisplayName("POST /api/discounts/apply — Применение промокода")
    class ApplyPromoCode {

        @Test
        @DisplayName("Успешное применение промокода — 200 OK")
        void applyPromoCode_success_returns200() throws Exception {
            ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                    .promoCode("SUMMER2025")
                    .orderAmount(new BigDecimal("3000.00"))
                    .categoryId(1L)
                    .build();

            ApplyPromoCodeResponse response = ApplyPromoCodeResponse.builder()
                    .applied(true)
                    .discountAmount(new BigDecimal("450.00"))
                    .finalAmount(new BigDecimal("2550.00"))
                    .discountName("Летняя скидка")
                    .discountId(1L)
                    .message("Промокод применён")
                    .build();

            when(discountService.applyPromoCode(any(ApplyPromoCodeRequest.class))).thenReturn(response);

            mockMvc.perform(post("/api/discounts/apply")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.applied").value(true))
                    .andExpect(jsonPath("$.discountAmount").value(450.00))
                    .andExpect(jsonPath("$.finalAmount").value(2550.00))
                    .andExpect(jsonPath("$.discountName").value("Летняя скидка"));
        }

        @Test
        @DisplayName("Применение невалидного промокода — 200 OK (applied=false)")
        void applyPromoCode_invalid_returnsNotApplied() throws Exception {
            ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                    .promoCode("INVALID")
                    .orderAmount(new BigDecimal("1000.00"))
                    .build();

            ApplyPromoCodeResponse response = ApplyPromoCodeResponse.builder()
                    .applied(false)
                    .discountAmount(BigDecimal.ZERO)
                    .finalAmount(new BigDecimal("1000.00"))
                    .message("Промокод не найден")
                    .build();

            when(discountService.applyPromoCode(any(ApplyPromoCodeRequest.class))).thenReturn(response);

            mockMvc.perform(post("/api/discounts/apply")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(request)))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.applied").value(false))
                    .andExpect(jsonPath("$.message").value("Промокод не найден"));
        }

        @Test
        @DisplayName("Применение без обязательных полей — 400 BAD REQUEST")
        void applyPromoCode_missingFields_returns400() throws Exception {
            String invalidJson = """
                    {
                        "promoCode": "",
                        "orderAmount": null
                    }
                    """;

            mockMvc.perform(post("/api/discounts/apply")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(invalidJson))
                    .andExpect(status().isBadRequest());
        }
    }

    // ==================== Валидация и проверки ====================

    @Nested
    @DisplayName("GET /api/discounts/validate & exists — Проверки промокода")
    class PromoCodeValidation {

        @Test
        @DisplayName("Валидный промокод — true")
        void validatePromoCode_valid_returnsTrue() throws Exception {
            when(discountService.isPromoCodeValid("SUMMER2025")).thenReturn(true);

            mockMvc.perform(get("/api/discounts/validate/SUMMER2025"))
                    .andExpect(status().isOk())
                    .andExpect(content().string("true"));
        }

        @Test
        @DisplayName("Невалидный промокод — false")
        void validatePromoCode_invalid_returnsFalse() throws Exception {
            when(discountService.isPromoCodeValid("EXPIRED")).thenReturn(false);

            mockMvc.perform(get("/api/discounts/validate/EXPIRED"))
                    .andExpect(status().isOk())
                    .andExpect(content().string("false"));
        }

        @Test
        @DisplayName("Промокод существует — true")
        void promoCodeExists_exists_returnsTrue() throws Exception {
            when(discountService.promoCodeExists("SUMMER2025")).thenReturn(true);

            mockMvc.perform(get("/api/discounts/exists/SUMMER2025"))
                    .andExpect(status().isOk())
                    .andExpect(content().string("true"));
        }

        @Test
        @DisplayName("Промокод не существует — false")
        void promoCodeExists_notExists_returnsFalse() throws Exception {
            when(discountService.promoCodeExists("NOPE")).thenReturn(false);

            mockMvc.perform(get("/api/discounts/exists/NOPE"))
                    .andExpect(status().isOk())
                    .andExpect(content().string("false"));
        }
    }

    // ==================== Поиск ====================

    @Nested
    @DisplayName("GET /api/discounts/search — Поиск")
    class SearchDiscounts {

        @Test
        @DisplayName("Поиск по запросу — 200 OK")
        void searchDiscounts_returns200() throws Exception {
            Page<Discount> page = new PageImpl<>(List.of(sampleDiscount));
            when(discountService.searchDiscounts(eq("лет"), any(Pageable.class))).thenReturn(page);
            when(discountMapper.toDto(any(Discount.class))).thenReturn(sampleDto);

            mockMvc.perform(get("/api/discounts/search")
                            .param("query", "лет")
                            .param("page", "0")
                            .param("size", "20"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.content").isArray())
                    .andExpect(jsonPath("$.content[0].name").value("Летняя скидка"));
        }
    }

    // ==================== Статистика ====================

    @Nested
    @DisplayName("GET /api/discounts/statistics — Статистика")
    class Statistics {

        @Test
        @DisplayName("Получение статистики — 200 OK")
        void getStatistics_returns200() throws Exception {
            DiscountStatisticsDto stats = DiscountStatisticsDto.builder()
                    .activeDiscountsCount(5)
                    .scheduledDiscountsCount(2)
                    .expiredDiscountsCount(10)
                    .totalUsagesThisMonth(150)
                    .totalSavingsAmount(new BigDecimal("25000.00"))
                    .averageDiscountAmount(new BigDecimal("350.50"))
                    .mostPopularPromoCode("SUMMER2025")
                    .mostPopularPromoCodeUsages(50)
                    .build();

            when(discountService.getDiscountStatistics()).thenReturn(stats);

            mockMvc.perform(get("/api/discounts/statistics"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$.activeDiscountsCount").value(5))
                    .andExpect(jsonPath("$.scheduledDiscountsCount").value(2))
                    .andExpect(jsonPath("$.expiredDiscountsCount").value(10))
                    .andExpect(jsonPath("$.totalUsagesThisMonth").value(150))
                    .andExpect(jsonPath("$.mostPopularPromoCode").value("SUMMER2025"))
                    .andExpect(jsonPath("$.mostPopularPromoCodeUsages").value(50));
        }
    }

    // ==================== Категории и истекающие ====================

    @Nested
    @DisplayName("GET /api/discounts/category & expiring — Доп. эндпоинты")
    class AdditionalEndpoints {

        @Test
        @DisplayName("Скидки по категории — 200 OK")
        void getByCategory_returns200() throws Exception {
            when(discountService.getDiscountsByCategory(1L)).thenReturn(List.of(sampleDiscount));
            when(discountMapper.toDtoList(anyList())).thenReturn(List.of(sampleDto));

            mockMvc.perform(get("/api/discounts/category/1"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$").isArray())
                    .andExpect(jsonPath("$[0].promoCode").value("SUMMER2025"));
        }

        @Test
        @DisplayName("Истекающие скидки (по умолчанию 7 дней) — 200 OK")
        void getExpiringDiscounts_default_returns200() throws Exception {
            when(discountService.getExpiringDiscounts(7)).thenReturn(List.of(sampleDiscount));
            when(discountMapper.toDtoList(anyList())).thenReturn(List.of(sampleDto));

            mockMvc.perform(get("/api/discounts/expiring"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$").isArray());
        }

        @Test
        @DisplayName("Истекающие скидки с кастомным периодом — 200 OK")
        void getExpiringDiscounts_custom_returns200() throws Exception {
            when(discountService.getExpiringDiscounts(14)).thenReturn(List.of(sampleDiscount));
            when(discountMapper.toDtoList(anyList())).thenReturn(List.of(sampleDto));

            mockMvc.perform(get("/api/discounts/expiring")
                            .param("days", "14"))
                    .andExpect(status().isOk())
                    .andExpect(jsonPath("$").isArray());
        }
    }

    // ==================== Увеличение счётчика использований ====================

    @Nested
    @DisplayName("POST /api/discounts/promo/{promoCode}/use — Использование промокода")
    class IncrementUsage {

        @Test
        @DisplayName("Увеличение счётчика — 200 OK")
        void incrementUsageCount_returns200() throws Exception {
            doNothing().when(discountService).incrementUsageCount("SUMMER2025");

            mockMvc.perform(post("/api/discounts/promo/SUMMER2025/use"))
                    .andExpect(status().isOk());

            verify(discountService).incrementUsageCount("SUMMER2025");
        }
    }
}
