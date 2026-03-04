package com.omstu.lavanda.discount.service.impl;

import com.omstu.lavanda.discount.dto.ApplyPromoCodeRequest;
import com.omstu.lavanda.discount.dto.ApplyPromoCodeResponse;
import com.omstu.lavanda.discount.dto.DiscountStatisticsDto;
import com.omstu.lavanda.discount.exception.DiscountNotFoundException;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountType;
import com.omstu.lavanda.discount.repository.DiscountRepository;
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
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

/**
 * Unit-тесты сервисного слоя DiscountServiceImpl.
 * Используется Mockito для изоляции от базы данных.
 */
@ExtendWith(MockitoExtension.class)
@DisplayName("DiscountServiceImpl — Unit-тесты")
class DiscountServiceImplTest {

    @Mock
    private DiscountRepository discountRepository;

    @InjectMocks
    private DiscountServiceImpl discountService;

    private Discount testDiscount;

    @BeforeEach
    void setUp() {
        testDiscount = Discount.builder()
                .id(1L)
                .name("Весенняя акция")
                .promoCode("SPRING2026")
                .discountType(DiscountType.PERCENTAGE)
                .discountValue(BigDecimal.valueOf(15))
                .startDate(LocalDate.of(2026, 3, 1))
                .endDate(LocalDate.of(2026, 4, 30))
                .usageLimit(100)
                .usageCount(0)
                .description("Скидка 15% на весеннюю коллекцию")
                .status(DiscountStatus.ACTIVE)
                .minOrderAmount(BigDecimal.valueOf(500))
                .maxDiscountAmount(BigDecimal.valueOf(2000))
                .createdBy(1L)
                .build();
    }

    // === Создание скидки ===

    @Nested
    @DisplayName("createDiscount — создание скидки")
    class CreateDiscountTests {

        @Test
        @DisplayName("Должен создать скидку с уникальным промокодом")
        void shouldCreateDiscount() {
            // given
            when(discountRepository.existsByPromoCodeIgnoreCase("SPRING2026")).thenReturn(false);
            when(discountRepository.save(any(Discount.class))).thenAnswer(i -> {
                Discount d = i.getArgument(0);
                d.setId(1L);
                return d;
            });

            // when
            Discount result = discountService.createDiscount(testDiscount);

            // then
            assertThat(result.getId()).isEqualTo(1L);
            assertThat(result.getPromoCode()).isEqualTo("SPRING2026");
            verify(discountRepository).save(any(Discount.class));
        }

        @Test
        @DisplayName("Должен бросить исключение при дублировании промокода")
        void shouldThrow_whenPromoCodeDuplicate() {
            // given
            when(discountRepository.existsByPromoCodeIgnoreCase("SPRING2026")).thenReturn(true);

            // when / then
            assertThatThrownBy(() -> discountService.createDiscount(testDiscount))
                    .isInstanceOf(IllegalArgumentException.class)
                    .hasMessageContaining("уже существует");
        }

        @Test
        @DisplayName("Должен инициализировать счётчик использований нулём")
        void shouldInitializeUsageCount() {
            // given
            testDiscount.setUsageCount(null);
            when(discountRepository.existsByPromoCodeIgnoreCase(anyString())).thenReturn(false);
            when(discountRepository.save(any(Discount.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Discount result = discountService.createDiscount(testDiscount);

            // then
            assertThat(result.getUsageCount()).isEqualTo(0);
        }
    }

    // === Получение скидок ===

    @Nested
    @DisplayName("getDiscount — получение скидок")
    class GetDiscountTests {

        @Test
        @DisplayName("Должен найти скидку по ID")
        void shouldFindById() {
            // given
            when(discountRepository.findById(1L)).thenReturn(Optional.of(testDiscount));

            // when
            Optional<Discount> result = discountService.getDiscountById(1L);

            // then
            assertThat(result).isPresent();
            assertThat(result.get().getName()).isEqualTo("Весенняя акция");
        }

        @Test
        @DisplayName("Должен найти скидку по промокоду (регистронезависимо)")
        void shouldFindByPromoCode() {
            // given
            when(discountRepository.findByPromoCodeIgnoreCase("spring2026"))
                    .thenReturn(Optional.of(testDiscount));

            // when
            Optional<Discount> result = discountService.getDiscountByPromoCode("spring2026");

            // then
            assertThat(result).isPresent();
            assertThat(result.get().getPromoCode()).isEqualTo("SPRING2026");
        }

        @Test
        @DisplayName("Должен вернуть все скидки с пагинацией")
        void shouldReturnAllPaginated() {
            // given
            Pageable pageable = PageRequest.of(0, 10);
            Page<Discount> page = new PageImpl<>(List.of(testDiscount), pageable, 1);
            when(discountRepository.findAll(pageable)).thenReturn(page);

            // when
            Page<Discount> result = discountService.getAllDiscounts(pageable);

            // then
            assertThat(result.getContent()).hasSize(1);
        }

        @Test
        @DisplayName("Должен вернуть активные скидки")
        void shouldReturnActiveDiscounts() {
            // given
            when(discountRepository.findActiveDiscounts(any(LocalDate.class)))
                    .thenReturn(List.of(testDiscount));

            // when
            List<Discount> result = discountService.getActiveDiscounts();

            // then
            assertThat(result).hasSize(1);
        }
    }

    // === Управление статусом ===

    @Nested
    @DisplayName("Управление статусом скидки")
    class StatusManagementTests {

        @Test
        @DisplayName("Должен активировать скидку")
        void shouldActivateDiscount() {
            // given
            testDiscount.setStatus(DiscountStatus.PAUSED);
            when(discountRepository.findById(1L)).thenReturn(Optional.of(testDiscount));
            when(discountRepository.save(any(Discount.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Discount result = discountService.activateDiscount(1L);

            // then
            assertThat(result.getStatus()).isEqualTo(DiscountStatus.ACTIVE);
        }

        @Test
        @DisplayName("Должен приостановить скидку")
        void shouldPauseDiscount() {
            // given
            when(discountRepository.findById(1L)).thenReturn(Optional.of(testDiscount));
            when(discountRepository.save(any(Discount.class))).thenAnswer(i -> i.getArgument(0));

            // when
            Discount result = discountService.pauseDiscount(1L);

            // then
            assertThat(result.getStatus()).isEqualTo(DiscountStatus.PAUSED);
        }

        @Test
        @DisplayName("Должен бросить исключение для несуществующей скидки")
        void shouldThrow_whenDiscountNotFoundForStatusUpdate() {
            // given
            when(discountRepository.findById(999L)).thenReturn(Optional.empty());

            // when / then
            assertThatThrownBy(() -> discountService.activateDiscount(999L))
                    .isInstanceOf(DiscountNotFoundException.class);
        }
    }

    // === Удаление скидки ===

    @Nested
    @DisplayName("deleteDiscount — удаление скидки")
    class DeleteDiscountTests {

        @Test
        @DisplayName("Должен удалить существующую скидку")
        void shouldDeleteDiscount() {
            // given
            when(discountRepository.existsById(1L)).thenReturn(true);

            // when
            discountService.deleteDiscount(1L);

            // then
            verify(discountRepository).deleteById(1L);
        }

        @Test
        @DisplayName("Должен бросить исключение при удалении несуществующей скидки")
        void shouldThrow_whenDeletingNonExistent() {
            // given
            when(discountRepository.existsById(999L)).thenReturn(false);

            // when / then
            assertThatThrownBy(() -> discountService.deleteDiscount(999L))
                    .isInstanceOf(DiscountNotFoundException.class);
        }
    }

    // === Применение промокода ===

    @Nested
    @DisplayName("applyPromoCode — применение промокода")
    class ApplyPromoCodeTests {

        @Test
        @DisplayName("Должен успешно применить процентный промокод")
        void shouldApplyPercentagePromoCode() {
            // given
            ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                    .promoCode("SPRING2026")
                    .orderAmount(BigDecimal.valueOf(1000))
                    .build();

            when(discountRepository.findByPromoCodeIgnoreCase("SPRING2026"))
                    .thenReturn(Optional.of(testDiscount));

            // when
            ApplyPromoCodeResponse result = discountService.applyPromoCode(request);

            // then
            assertThat(result.isApplied()).isTrue();
            assertThat(result.getDiscountAmount()).isEqualByComparingTo(BigDecimal.valueOf(150));
            assertThat(result.getFinalAmount()).isEqualByComparingTo(BigDecimal.valueOf(850));
            assertThat(result.getMessage()).contains("успешно");
        }

        @Test
        @DisplayName("Должен вернуть applied=false для несуществующего промокода")
        void shouldReturnNotApplied_whenPromoCodeNotFound() {
            // given
            ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                    .promoCode("INVALID")
                    .orderAmount(BigDecimal.valueOf(1000))
                    .build();

            when(discountRepository.findByPromoCodeIgnoreCase("INVALID"))
                    .thenReturn(Optional.empty());

            // when
            ApplyPromoCodeResponse result = discountService.applyPromoCode(request);

            // then
            assertThat(result.isApplied()).isFalse();
            assertThat(result.getMessage()).contains("не найден");
        }

        @Test
        @DisplayName("Должен отклонить приостановленный промокод")
        void shouldReject_whenPaused() {
            // given
            testDiscount.setStatus(DiscountStatus.PAUSED);
            ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                    .promoCode("SPRING2026")
                    .orderAmount(BigDecimal.valueOf(1000))
                    .build();

            when(discountRepository.findByPromoCodeIgnoreCase("SPRING2026"))
                    .thenReturn(Optional.of(testDiscount));

            // when
            ApplyPromoCodeResponse result = discountService.applyPromoCode(request);

            // then
            assertThat(result.isApplied()).isFalse();
            assertThat(result.getMessage()).contains("приостановлен");
        }

        @Test
        @DisplayName("Должен отклонить промокод для неподходящей категории")
        void shouldReject_whenCategoryMismatch() {
            // given
            testDiscount.setCategoryId(1L);
            ApplyPromoCodeRequest request = ApplyPromoCodeRequest.builder()
                    .promoCode("SPRING2026")
                    .orderAmount(BigDecimal.valueOf(1000))
                    .categoryId(2L)
                    .build();

            when(discountRepository.findByPromoCodeIgnoreCase("SPRING2026"))
                    .thenReturn(Optional.of(testDiscount));

            // when
            ApplyPromoCodeResponse result = discountService.applyPromoCode(request);

            // then
            assertThat(result.isApplied()).isFalse();
            assertThat(result.getMessage()).contains("категории");
        }
    }

    // === Валидация промокода ===

    @Nested
    @DisplayName("isPromoCodeValid — проверка валидности")
    class ValidatePromoCodeTests {

        @Test
        @DisplayName("Должен вернуть true для активного промокода")
        void shouldReturnTrue_whenActive() {
            // given
            when(discountRepository.findByPromoCodeIgnoreCase("SPRING2026"))
                    .thenReturn(Optional.of(testDiscount));

            // when
            boolean result = discountService.isPromoCodeValid("SPRING2026");

            // then
            assertThat(result).isTrue();
        }

        @Test
        @DisplayName("Должен вернуть false для несуществующего промокода")
        void shouldReturnFalse_whenNotFound() {
            // given
            when(discountRepository.findByPromoCodeIgnoreCase("INVALID"))
                    .thenReturn(Optional.empty());

            // when
            boolean result = discountService.isPromoCodeValid("INVALID");

            // then
            assertThat(result).isFalse();
        }
    }

    // === Увеличение счётчика использований ===

    @Nested
    @DisplayName("incrementUsageCount — счётчик использований")
    class IncrementUsageTests {

        @Test
        @DisplayName("Должен увеличить счётчик использований")
        void shouldIncrementUsageCount() {
            // given
            when(discountRepository.findByPromoCodeIgnoreCase("SPRING2026"))
                    .thenReturn(Optional.of(testDiscount));
            when(discountRepository.save(any(Discount.class))).thenAnswer(i -> i.getArgument(0));

            // when
            discountService.incrementUsageCount("SPRING2026");

            // then
            assertThat(testDiscount.getUsageCount()).isEqualTo(1);
            verify(discountRepository).save(testDiscount);
        }

        @Test
        @DisplayName("Должен бросить исключение для несуществующего промокода")
        void shouldThrow_whenIncrementingNonExistent() {
            // given
            when(discountRepository.findByPromoCodeIgnoreCase("INVALID"))
                    .thenReturn(Optional.empty());

            // when / then
            assertThatThrownBy(() -> discountService.incrementUsageCount("INVALID"))
                    .isInstanceOf(DiscountNotFoundException.class);
        }
    }

    // === Статистика ===

    @Nested
    @DisplayName("getDiscountStatistics — статистика")
    class StatisticsTests {

        @Test
        @DisplayName("Должен вернуть корректную статистику")
        void shouldReturnStatistics() {
            // given
            when(discountRepository.countActiveDiscounts(any())).thenReturn(5L);
            when(discountRepository.countScheduledDiscounts(any())).thenReturn(2L);
            when(discountRepository.countExpiredDiscounts(any())).thenReturn(10L);
            when(discountRepository.getTotalUsageCount()).thenReturn(150L);
            when(discountRepository.findMostPopularDiscounts(any())).thenReturn(List.of(testDiscount));
            when(discountRepository.findAll()).thenReturn(List.of(testDiscount));

            // when
            DiscountStatisticsDto stats = discountService.getDiscountStatistics();

            // then
            assertThat(stats.getActiveDiscountsCount()).isEqualTo(5);
            assertThat(stats.getScheduledDiscountsCount()).isEqualTo(2);
            assertThat(stats.getExpiredDiscountsCount()).isEqualTo(10);
            assertThat(stats.getTotalUsagesThisMonth()).isEqualTo(150);
        }
    }

    // === Поиск ===

    @Nested
    @DisplayName("searchDiscounts — поиск скидок")
    class SearchTests {

        @Test
        @DisplayName("Должен вернуть результаты поиска")
        void shouldReturnSearchResults() {
            // given
            Pageable pageable = PageRequest.of(0, 10);
            Page<Discount> page = new PageImpl<>(List.of(testDiscount), pageable, 1);
            when(discountRepository.searchByNameOrPromoCode("весен", pageable)).thenReturn(page);

            // when
            Page<Discount> result = discountService.searchDiscounts("весен", pageable);

            // then
            assertThat(result.getContent()).hasSize(1);
        }
    }

    // === Проверка существования промокода ===

    @Test
    @DisplayName("promoCodeExists — должен проверить существование промокода")
    void shouldCheckPromoCodeExists() {
        // given
        when(discountRepository.existsByPromoCodeIgnoreCase("SPRING2026")).thenReturn(true);
        when(discountRepository.existsByPromoCodeIgnoreCase("NONEXISTENT")).thenReturn(false);

        // when / then
        assertThat(discountService.promoCodeExists("SPRING2026")).isTrue();
        assertThat(discountService.promoCodeExists("NONEXISTENT")).isFalse();
    }
}
