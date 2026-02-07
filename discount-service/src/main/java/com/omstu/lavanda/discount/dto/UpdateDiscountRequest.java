package com.omstu.lavanda.discount.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.omstu.lavanda.discount.model.DiscountType;
import jakarta.validation.constraints.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

/**
 * DTO для обновления скидки/промокода
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class UpdateDiscountRequest {

    @Size(min = 2, max = 100, message = "Название скидки должно быть от 2 до 100 символов")
    private String name;

    private DiscountType discountType;

    @DecimalMin(value = "0.01", message = "Размер скидки должен быть больше 0")
    @Digits(integer = 8, fraction = 2, message = "Некорректный формат размера скидки")
    private BigDecimal discountValue;

    @JsonFormat(pattern = "yyyy-MM-dd")
    private LocalDate startDate;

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
}
