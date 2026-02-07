package com.omstu.lavanda.discount.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * DTO для результата применения промокода
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplyPromoCodeResponse {

    /**
     * Применён ли промокод успешно
     */
    private boolean applied;

    /**
     * Размер скидки
     */
    private BigDecimal discountAmount;

    /**
     * Итоговая сумма после скидки
     */
    private BigDecimal finalAmount;

    /**
     * Название скидки
     */
    private String discountName;

    /**
     * Сообщение (например, причина неприменения)
     */
    private String message;

    /**
     * ID скидки (для сохранения в заказе)
     */
    private Long discountId;
}
