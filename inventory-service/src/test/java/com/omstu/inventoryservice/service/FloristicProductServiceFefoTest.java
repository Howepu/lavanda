package com.omstu.inventoryservice.service;

import com.omstu.inventoryservice.dto.FefoAllocationPlanDto;
import com.omstu.inventoryservice.dto.FefoBatchAllocationDto;
import com.omstu.inventoryservice.mapper.FloristicProductMapper;
import com.omstu.inventoryservice.model.FloristicProduct;
import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.repository.CategoryRepository;
import com.omstu.inventoryservice.repository.FloristicProductRepository;
import com.omstu.inventoryservice.repository.FreshnessCalendarRepository;
import com.omstu.inventoryservice.repository.FreshnessReservationRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

/**
 * Юнит-тесты для FEFO-плана распределения партий.
 *
 * <p>Главная цель — зафиксировать корректный расчёт
 * {@link FefoBatchAllocationDto#getRemainingQuantityAfterAllocation()}.
 * Ранее в поле попадал общий недобор запроса, из-за чего UI печатал
 * «Остаток после: 0» даже при крупной оставшейся партии.</p>
 */
@ExtendWith(MockitoExtension.class)
class FloristicProductServiceFefoTest {

    @Mock
    private FloristicProductRepository floristicProductRepository;

    @Mock
    private CategoryRepository categoryRepository;

    @Mock
    private FreshnessCalendarRepository freshnessCalendarRepository;

    @Mock
    private FreshnessReservationRepository freshnessReservationRepository;

    @Mock
    private FreshnessCalendarService freshnessCalendarService;

    @Mock
    private FloristicProductMapper floristicProductMapper;

    @InjectMocks
    private FloristicProductService service;

    private static final Long PRODUCT_ID = 36L; // Пион белый из демо-данных
    private static final String PRODUCT_NAME = "Пион белый";

    private FloristicProduct product;

    @BeforeEach
    void setUp() {
        product = new FloristicProduct();
        product.setId(PRODUCT_ID);
        product.setName(PRODUCT_NAME);
    }

    @Test
    void remainingAfterAllocation_equalsBatchAvailableMinusAllocated_whenFullyCoveredBySingleBatch() {
        // given: одна партия из 12 штук, запрашиваем 1
        FreshnessCalendar batch = buildBatch(101L, 12, LocalDate.now().plusDays(5));
        when(floristicProductRepository.findById(PRODUCT_ID)).thenReturn(Optional.of(product));
        when(freshnessCalendarRepository.findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(PRODUCT_ID))
                .thenReturn(List.of(batch));

        // when
        FefoAllocationPlanDto plan = service.getFefoAllocationPlan(PRODUCT_ID, 1);

        // then: одна аллокация, остаток партии = 11 (а не 0, как было из-за бага)
        assertThat(plan.getFulfilledQuantity()).isEqualTo(1);
        assertThat(plan.getShortageQuantity()).isZero();
        assertThat(plan.getFullyAllocated()).isTrue();
        assertThat(plan.getBatchAllocations()).hasSize(1);

        FefoBatchAllocationDto allocation = plan.getBatchAllocations().get(0);
        assertThat(allocation.getAllocatedQuantity()).isEqualTo(1);
        assertThat(allocation.getAvailableQuantity()).isEqualTo(12);
        assertThat(allocation.getRemainingQuantityAfterAllocation()).isEqualTo(11);
    }

    @Test
    void remainingAfterAllocation_forEachBatch_isBatchLocalRemainder_notOverallRequestShortfall() {
        // given: две партии (5 и 10), запрашиваем 12. Полное покрытие.
        FreshnessCalendar first = buildBatch(201L, 5, LocalDate.now().plusDays(2));
        FreshnessCalendar second = buildBatch(202L, 10, LocalDate.now().plusDays(7));
        when(floristicProductRepository.findById(PRODUCT_ID)).thenReturn(Optional.of(product));
        when(freshnessCalendarRepository.findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(PRODUCT_ID))
                .thenReturn(List.of(first, second));

        // when
        FefoAllocationPlanDto plan = service.getFefoAllocationPlan(PRODUCT_ID, 12);

        // then: первая полностью израсходована (0 остаток), вторая частично (3 остаток)
        assertThat(plan.getFulfilledQuantity()).isEqualTo(12);
        assertThat(plan.getShortageQuantity()).isZero();
        assertThat(plan.getBatchAllocations()).hasSize(2);

        FefoBatchAllocationDto a1 = plan.getBatchAllocations().get(0);
        assertThat(a1.getAllocatedQuantity()).isEqualTo(5);
        assertThat(a1.getRemainingQuantityAfterAllocation()).isZero();

        FefoBatchAllocationDto a2 = plan.getBatchAllocations().get(1);
        assertThat(a2.getAllocatedQuantity()).isEqualTo(7);
        assertThat(a2.getRemainingQuantityAfterAllocation()).isEqualTo(3);
    }

    @Test
    void remainingAfterAllocation_handlesShortageWithoutNegativeValues() {
        // given: одна партия из 4 штук, запрашиваем 10 (нехватка 6)
        FreshnessCalendar batch = buildBatch(301L, 4, LocalDate.now().plusDays(3));
        when(floristicProductRepository.findById(PRODUCT_ID)).thenReturn(Optional.of(product));
        when(freshnessCalendarRepository.findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(PRODUCT_ID))
                .thenReturn(List.of(batch));

        // when
        FefoAllocationPlanDto plan = service.getFefoAllocationPlan(PRODUCT_ID, 10);

        // then
        assertThat(plan.getFulfilledQuantity()).isEqualTo(4);
        assertThat(plan.getShortageQuantity()).isEqualTo(6);
        assertThat(plan.getFullyAllocated()).isFalse();
        FefoBatchAllocationDto only = plan.getBatchAllocations().get(0);
        assertThat(only.getAllocatedQuantity()).isEqualTo(4);
        assertThat(only.getRemainingQuantityAfterAllocation()).isZero();
    }

    @Test
    void expiredBatches_areExcluded_fromFefoPlan() {
        // given: одна просроченная партия и одна свежая
        FreshnessCalendar expired = buildBatch(401L, 20, LocalDate.now().minusDays(1));
        FreshnessCalendar fresh = buildBatch(402L, 3, LocalDate.now().plusDays(5));
        when(floristicProductRepository.findById(PRODUCT_ID)).thenReturn(Optional.of(product));
        when(freshnessCalendarRepository.findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(PRODUCT_ID))
                .thenReturn(List.of(expired, fresh));

        // when
        FefoAllocationPlanDto plan = service.getFefoAllocationPlan(PRODUCT_ID, 2);

        // then: только свежая участвует
        assertThat(plan.getBatchAllocations()).hasSize(1);
        assertThat(plan.getBatchAllocations().get(0).getFreshnessId()).isEqualTo(402L);
        assertThat(plan.getBatchAllocations().get(0).getRemainingQuantityAfterAllocation()).isEqualTo(1);
    }

    @Test
    void requestedQuantity_mustBePositive() {
        // given: реп.моки не нужны, валидация до их вызова
        org.junit.jupiter.api.Assertions.assertThrows(
                IllegalArgumentException.class,
                () -> service.getFefoAllocationPlan(PRODUCT_ID, 0)
        );
        org.junit.jupiter.api.Assertions.assertThrows(
                IllegalArgumentException.class,
                () -> service.getFefoAllocationPlan(PRODUCT_ID, null)
        );
    }

    // ---------------------------------------------------------------------

    private FreshnessCalendar buildBatch(Long id, int quantity, LocalDate expiryDate) {
        FreshnessCalendar batch = new FreshnessCalendar();
        batch.setId(id);
        batch.setFlowerId(PRODUCT_ID);
        batch.setBatchNumber("TEST-" + id);
        batch.setQuantity(quantity);
        batch.setReservedQuantity(0);
        batch.setConsumedQuantity(0);
        batch.setWrittenOffQuantity(0);
        batch.setDeliveryDate(expiryDate.minusDays(10));
        batch.setExpiryDate(expiryDate);
        batch.setFreshnessStatus(FreshnessStatus.FRESH);
        batch.setIsSold(false);
        batch.setDiscountPercentage(0);
        return batch;
    }
}
