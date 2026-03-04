package com.omstu.lavanda.discount.service.impl;

import com.omstu.lavanda.discount.dto.ApplyPromoCodeRequest;
import com.omstu.lavanda.discount.dto.ApplyPromoCodeResponse;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountType;
import com.omstu.lavanda.discount.repository.DiscountRepository;
import com.omstu.lavanda.discount.service.DiscountService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;

/**
 * Интеграционные тесты DiscountService с реальной базой данных (Testcontainers).
 * Проверяет JPA, Liquibase-миграции и бизнес-логику скидок.
 */
@SpringBootTest
@Testcontainers
@DisplayName("DiscountService — Интеграционные тесты (Testcontainers)")
class DiscountServiceIntegrationTest {

    @Container
    static PostgreSQLContainer<?> postgres = new PostgreSQLContainer<>("postgres:15-alpine")
            .withDatabaseName("lavanda_discounts_test")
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
    private DiscountService discountService;

    @Autowired
    private DiscountRepository discountRepository;

    @BeforeEach
    void cleanDatabase() {
        discountRepository.deleteAll();
    }

    private Discount createTestDiscount(String name, String promoCode) {
        return Discount.builder()
                .name(name)
                .promoCode(promoCode)
                .discountType(DiscountType.PERCENTAGE)
                .discountValue(BigDecimal.valueOf(10))
                .startDate(LocalDate.now().minusDays(1))
                .endDate(LocalDate.now().plusDays(30))
                .usageLimit(50)
                .usageCount(0)
                .description("Тестовая скидка " + name)
                .status(DiscountStatus.ACTIVE)
                .minOrderAmount(BigDecimal.valueOf(300))
                .createdBy(1L)
                .build();
    }

    @Test
    @DisplayName("Должен создать скидку и сохранить в БД")
    void shouldCreateAndPersist() {
        // given
        Discount discount = createTestDiscount("Тестовая скидка", "TEST2026");

        // when
        Discount saved = discountService.createDiscount(discount);

        // then
        assertThat(saved.getId()).isNotNull();
        assertThat(saved.getPromoCode()).isEqualTo("TEST2026");

        Optional<Discount> fromDb = discountService.getDiscountById(saved.getId());
        assertThat(fromDb).isPresent();
    }

    @Test
    @DisplayName("Должен найти скидку по промокоду")
    void shouldFindByPromoCode() {
        // given
        discountService.createDiscount(createTestDiscount("Промо-поиск", "FINDME123"));

        // when
        Optional<Discount> found = discountService.getDiscountByPromoCode("FINDME123");

        // then
        assertThat(found).isPresent();
        assertThat(found.get().getName()).isEqualTo("Промо-поиск");
    }

    @Test
    @DisplayName("Не должен создать скидку с дублирующимся промокодом")
    void shouldRejectDuplicatePromoCode() {
        // given
        discountService.createDiscount(createTestDiscount("Первая", "DUPCODE"));

        // when / then
        Discount duplicate = createTestDiscount("Вторая", "DUPCODE");
        assertThatThrownBy(() -> discountService.createDiscount(duplicate))
                .isInstanceOf(IllegalArgumentException.class)
                .hasMessageContaining("уже существует");
    }

    @Test
    @DisplayName("Должен применить процентный промокод к заказу")
    void shouldApplyPercentagePromoCode() {
        // given
        discountService.createDiscount(createTestDiscount("Процентная", "PERCENT10"));

        ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                .promoCode("PERCENT10")
                .orderAmount(BigDecimal.valueOf(1000))
                .build();

        // when
        ApplyPromoCodeResponse response = discountService.applyPromoCode(request);

        // then
        assertThat(response.isApplied()).isTrue();
        assertThat(response.getDiscountAmount()).isEqualByComparingTo(BigDecimal.valueOf(100));
        assertThat(response.getFinalAmount()).isEqualByComparingTo(BigDecimal.valueOf(900));
    }

    @Test
    @DisplayName("Должен применить фиксированную скидку")
    void shouldApplyFixedAmountDiscount() {
        // given
        Discount fixed = Discount.builder()
                .name("Фиксированная скидка")
                .promoCode("FIXED500")
                .discountType(DiscountType.FIXED_AMOUNT)
                .discountValue(BigDecimal.valueOf(500))
                .startDate(LocalDate.now().minusDays(1))
                .endDate(LocalDate.now().plusDays(30))
                .usageLimit(10)
                .usageCount(0)
                .status(DiscountStatus.ACTIVE)
                .createdBy(1L)
                .build();
        discountService.createDiscount(fixed);

        ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                .promoCode("FIXED500")
                .orderAmount(BigDecimal.valueOf(2000))
                .build();

        // when
        ApplyPromoCodeResponse response = discountService.applyPromoCode(request);

        // then
        assertThat(response.isApplied()).isTrue();
        assertThat(response.getDiscountAmount()).isEqualByComparingTo(BigDecimal.valueOf(500));
        assertThat(response.getFinalAmount()).isEqualByComparingTo(BigDecimal.valueOf(1500));
    }

    @Test
    @DisplayName("Должен активировать и приостанавливать скидку")
    void shouldToggleDiscountStatus() {
        // given
        Discount discount = discountService.createDiscount(createTestDiscount("Переключение", "TOGGLE"));

        // ACTIVE → PAUSED
        Discount paused = discountService.pauseDiscount(discount.getId());
        assertThat(paused.getStatus()).isEqualTo(DiscountStatus.PAUSED);

        // PAUSED → ACTIVE
        Discount reactivated = discountService.activateDiscount(discount.getId());
        assertThat(reactivated.getStatus()).isEqualTo(DiscountStatus.ACTIVE);
    }

    @Test
    @DisplayName("Должен увеличить счётчик использований промокода")
    void shouldIncrementUsageCount() {
        // given
        Discount discount = discountService.createDiscount(createTestDiscount("Счётчик", "COUNTER1"));
        assertThat(discount.getUsageCount()).isEqualTo(0);

        // when
        discountService.incrementUsageCount("COUNTER1");
        discountService.incrementUsageCount("COUNTER1");

        // then
        Optional<Discount> updated = discountService.getDiscountByPromoCode("COUNTER1");
        assertThat(updated).isPresent();
        assertThat(updated.get().getUsageCount()).isEqualTo(2);
    }

    @Test
    @DisplayName("Должен удалить скидку")
    void shouldDeleteDiscount() {
        // given
        Discount discount = discountService.createDiscount(createTestDiscount("Удаляемая", "DELETE1"));

        // when
        discountService.deleteDiscount(discount.getId());

        // then
        Optional<Discount> found = discountService.getDiscountById(discount.getId());
        assertThat(found).isEmpty();
    }

    @Test
    @DisplayName("Должен вернуть статистику по скидкам")
    void shouldReturnStatistics() {
        // given
        discountService.createDiscount(createTestDiscount("Активная 1", "STAT001"));
        discountService.createDiscount(createTestDiscount("Активная 2", "STAT002"));

        // when
        var stats = discountService.getDiscountStatistics();

        // then
        assertThat(stats).isNotNull();
        assertThat(stats.getActiveDiscountsCount()).isGreaterThanOrEqualTo(2);
    }

    @Test
    @DisplayName("Должен корректно искать скидки по названию")
    void shouldSearchByName() {
        // given
        discountService.createDiscount(createTestDiscount("Весенняя распродажа", "SPRING01"));
        discountService.createDiscount(createTestDiscount("Летняя акция", "SUMMER01"));

        // when
        var result = discountService.searchDiscounts("весен", PageRequest.of(0, 10));

        // then
        assertThat(result.getContent()).hasSize(1);
        assertThat(result.getContent().get(0).getName()).contains("Весенняя");
    }

    @Test
    @DisplayName("isPromoCodeValid — должен вернуть true для активного кода")
    void shouldValidateActivePromoCode() {
        // given
        discountService.createDiscount(createTestDiscount("Валидная", "VALID01"));

        // when / then
        assertThat(discountService.isPromoCodeValid("VALID01")).isTrue();
        assertThat(discountService.isPromoCodeValid("NONEXIST")).isFalse();
    }
}
