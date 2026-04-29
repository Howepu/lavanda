package com.omstu.lavanda.discount.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.omstu.lavanda.discount.model.DiscountTriggerType;
import com.omstu.lavanda.discount.model.DiscountType;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO для создания новой скидки/промокода
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateDiscountRequest {

    @NotBlank(message = "Название скидки обязательно")
    @Size(min = 2, max = 100, message = "Название скидки должно быть от 2 до 100 символов")
    private String name;

    @NotBlank(message = "Промокод обязателен")
    @Size(min = 3, max = 50, message = "Промокод должен быть от 3 до 50 символов")
    @Pattern(regexp = "^[A-Z0-9_-]+$", message = "Промокод может содержать только заглавные буквы, цифры, _ и -")
    private String promoCode;

    @NotNull(message = "Тип скидки обязателен")
    private DiscountType discountType;

    @NotNull(message = "Размер скидки обязателен")
    @DecimalMin(value = "0.01", message = "Размер скидки должен быть больше 0")
    @Digits(integer = 8, fraction = 2, message = "Некорректный формат размера скидки")
    private BigDecimal discountValue;

    @NotNull(message = "Дата начала обязательна")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;

    @NotNull(message = "Дата окончания обязательна")
    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate endDate;

    private Long categoryId;

    private String categoryName;

    @Min(value = 1, message = "Лимит использований должен быть больше 0")
    private Integer usageLimit;

    @Size(max = 500, message = "Описание не должно превышать 500 символов")
    private String description;

    @DecimalMin(value = "0.0", message = "Минимальная сумма заказа не может быть отрицательной")
    @Digits(integer = 8, fraction = 2, message = "Некорректный формат минимальной суммы")
    private BigDecimal minOrderAmount;

    @DecimalMin(value = "0.0", message = "Максимальная сумма скидки не может быть отрицательной")
    @Digits(integer = 8, fraction = 2, message = "Некорректный формат максимальной суммы скидки")
    private BigDecimal maxDiscountAmount;

    /**
     * Активировать скидку сразу после создания
     */
    private boolean activateImmediately = false;

    private Long createdBy;

    private DiscountTriggerType triggerType = DiscountTriggerType.MANUAL;
}
