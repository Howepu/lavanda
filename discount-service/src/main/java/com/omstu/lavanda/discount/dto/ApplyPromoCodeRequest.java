package com.omstu.lavanda.discount.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * DTO для запроса применения промокода
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class ApplyPromoCodeRequest {

    @NotBlank(message = "Промокод обязателен")
    private String promoCode;

    @NotNull(message = "Сумма заказа обязательна")
    @Positive(message = "Сумма заказа должна быть больше 0")
    private BigDecimal orderAmount;

    /**
     * ID категории товаров в заказе (для проверки применимости скидки)
     */
    private Long categoryId;
}
