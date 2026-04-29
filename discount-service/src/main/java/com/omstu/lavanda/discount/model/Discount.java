package com.omstu.lavanda.discount.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Сущность скидки/промокода в цветочной мастерской LAVANDA
 */
@Entity
@Table(name = "discounts")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Discount {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Название скидки
     */
    @Column(name = "name", nullable = false)
    private String name;

    /**
     * Промокод (уникальный код для применения скидки)
     */
    @Column(name = "promo_code", unique = true, nullable = false)
    private String promoCode;

    /**
     * Тип скидки (процентная или фиксированная)
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "discount_type", nullable = false)
    private DiscountType discountType;

    /**
     * Размер скидки (процент или сумма в рублях)
     */
    @Column(name = "discount_value", nullable = false, precision = 10, scale = 2)
    private BigDecimal discountValue;

    /**
     * Дата начала действия скидки
     */
    @Column(name = "start_date", nullable = false)
    private LocalDate startDate;

    /**
     * Дата окончания действия скидки
     */
    @Column(name = "end_date", nullable = false)
    private LocalDate endDate;

    /**
     * ID категории товаров, к которой применяется скидка (null = все категории)
     */
    @Column(name = "category_id")
    private Long categoryId;

    /**
     * Название категории товаров (для отображения)
     */
    @Column(name = "category_name")
    private String categoryName;

    /**
     * Лимит использований (null = безлимитная)
     */
    @Column(name = "usage_limit")
    private Integer usageLimit;

    /**
     * Количество использований
     */
    @Column(name = "usage_count", nullable = false)
    @Builder.Default
    private Integer usageCount = 0;

    /**
     * Описание скидки
     */
    @Column(name = "description", columnDefinition = "TEXT")
    private String description;

    /**
     * Статус скидки
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private DiscountStatus status;

    /**
     * Минимальная сумма заказа для применения скидки
     */
    @Column(name = "min_order_amount", precision = 10, scale = 2)
    private BigDecimal minOrderAmount;

    /**
     * Максимальная сумма скидки (для процентных скидок)
     */
    @Column(name = "max_discount_amount", precision = 10, scale = 2)
    private BigDecimal maxDiscountAmount;

    /**
     * Дата создания записи
     */
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Дата последнего обновления записи
     */
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    /**
     * ID пользователя, создавшего скидку
     */
    @Column(name = "created_by")
    private Long createdBy;

    /**
     * Тип триггера: MANUAL (промокод), FIRST_ORDER, BIRTHDAY, CUMULATIVE_AMOUNT, HOLIDAY_AUTO
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "trigger_type", nullable = false)
    @Builder.Default
    private DiscountTriggerType triggerType = DiscountTriggerType.MANUAL;

    /**
     * Проверить, активна ли скидка на текущую дату
     */
    public boolean isActive() {
        LocalDate today = LocalDate.now();
        return status == DiscountStatus.ACTIVE 
                && !today.isBefore(startDate) 
                && !today.isAfter(endDate)
                && (usageLimit == null || usageCount < usageLimit);
    }

    /**
     * Проверить, исчерпан ли лимит использований
     */
    public boolean isExhausted() {
        return usageLimit != null && usageCount >= usageLimit;
    }

    /**
     * Рассчитать размер скидки для суммы заказа
     */
    public BigDecimal calculateDiscountAmount(BigDecimal orderAmount) {
        if (!isActive()) {
            return BigDecimal.ZERO;
        }
        
        if (minOrderAmount != null && orderAmount.compareTo(minOrderAmount) < 0) {
            return BigDecimal.ZERO;
        }

        BigDecimal discount;
        if (discountType == DiscountType.PERCENTAGE) {
            discount = orderAmount.multiply(discountValue).divide(BigDecimal.valueOf(100), 2, java.math.RoundingMode.HALF_UP);
            if (maxDiscountAmount != null && discount.compareTo(maxDiscountAmount) > 0) {
                discount = maxDiscountAmount;
            }
        } else {
            discount = discountValue;
        }

        // Скидка не может быть больше суммы заказа
        if (discount.compareTo(orderAmount) > 0) {
            discount = orderAmount;
        }

        return discount;
    }

    /**
     * Увеличить счётчик использований
     */
    public void incrementUsageCount() {
        this.usageCount++;
        if (isExhausted()) {
            this.status = DiscountStatus.EXHAUSTED;
        }
    }

    /**
     * Обновить статус на основе текущей даты и лимитов
     */
    public void updateStatusBasedOnDate() {
        LocalDate today = LocalDate.now();
        
        if (isExhausted()) {
            this.status = DiscountStatus.EXHAUSTED;
        } else if (today.isBefore(startDate)) {
            this.status = DiscountStatus.SCHEDULED;
        } else if (today.isAfter(endDate)) {
            this.status = DiscountStatus.EXPIRED;
        }
        // Если статус PAUSED - не меняем его автоматически
    }
}
