package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;

@Entity
@Table(name = "freshness_calendar")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FreshnessCalendar {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "flower_id")
    private Long flowerId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "flower_id", insertable = false, updatable = false)
    private Product flower;

    @Column(name = "batch_number", nullable = false, length = 100)
    private String batchNumber;

    @Column(nullable = false)
    private Integer quantity;

    @Column(name = "delivery_date", nullable = false)
    private LocalDate deliveryDate;

    @Column(name = "expiry_date", nullable = false)
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "freshness_status", nullable = false, length = 50)
    private FreshnessStatus freshnessStatus = FreshnessStatus.FRESH;

    @Column(name = "storage_conditions", length = 200)
    private String storageConditions;

    @Column(name = "temperature_celsius")
    private Integer temperatureCelsius;

    @Column(name = "humidity_percentage")
    private Integer humidityPercentage;

    @Column(name = "discount_percentage")
    private Integer discountPercentage = 0;

    @Column(name = "is_sold", nullable = false)
    private Boolean isSold = false;

    @Column(name = "sold_date")
    private LocalDate soldDate;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        createdAt = LocalDateTime.now();
        updatedAt = LocalDateTime.now();
        if (freshnessStatus == null) {
            updateFreshnessStatus();
        }
    }

    @PreUpdate
    protected void onUpdate() {
        updatedAt = LocalDateTime.now();
    }

    /**
     * Рассчитывает процент свежести (100% = только поступил, 0% = истек)
     */
    public int calculateFreshnessPercentage() {
        long totalDays = ChronoUnit.DAYS.between(deliveryDate, expiryDate);
        long daysRemaining = ChronoUnit.DAYS.between(LocalDate.now(), expiryDate);
        
        if (daysRemaining <= 0) {
            return 0;
        }
        if (totalDays <= 0) {
            return 100;
        }
        
        return (int) Math.max(0, Math.min(100, (daysRemaining * 100) / totalDays));
    }

    /**
     * Возвращает количество дней до истечения срока
     */
    public long getDaysRemaining() {
        return ChronoUnit.DAYS.between(LocalDate.now(), expiryDate);
    }

    /**
     * Возвращает количество дней с момента поступления
     */
    public long getDaysFromDelivery() {
        return ChronoUnit.DAYS.between(deliveryDate, LocalDate.now());
    }

    /**
     * Обновляет статус свежести на основе текущей даты
     */
    public void updateFreshnessStatus() {
        int freshnessPercentage = calculateFreshnessPercentage();
        
        if (freshnessPercentage <= 0) {
            this.freshnessStatus = FreshnessStatus.EXPIRED;
        } else if (freshnessPercentage >= 80) {
            this.freshnessStatus = FreshnessStatus.FRESH;
        } else if (freshnessPercentage >= 50) {
            this.freshnessStatus = FreshnessStatus.GOOD;
        } else if (freshnessPercentage >= 30) {
            this.freshnessStatus = FreshnessStatus.FAIR;
        } else if (freshnessPercentage >= 10) {
            this.freshnessStatus = FreshnessStatus.POOR;
        } else {
            this.freshnessStatus = FreshnessStatus.CRITICAL;
        }
    }

    /**
     * Рассчитывает рекомендуемую скидку на основе свежести (ступенчатая шкала).
     * Свежесть > 70%: скидка не нужна (0%)
     * Свежесть 51-70%: 10%
     * Свежесть 31-50%: 20%
     * Свежесть 11-30%: 30%
     * Свежесть ≤ 10%: 50%
     */
    public int calculateRecommendedDiscount() {
        int freshnessPercentage = calculateFreshnessPercentage();
        
        if (freshnessPercentage <= 10) {
            return 50; // 50% скидка на критичные товары
        } else if (freshnessPercentage <= 30) {
            return 30; // 30% скидка
        } else if (freshnessPercentage <= 50) {
            return 20; // 20% скидка
        } else if (freshnessPercentage <= 70) {
            return 10; // 10% скидка
        }
        return 0;
    }

    /**
     * Рассчитывает потенциальные потери если не продать
     */
    public BigDecimal calculatePotentialLoss(BigDecimal costPrice) {
        if (costPrice == null) return BigDecimal.ZERO;
        return costPrice.multiply(BigDecimal.valueOf(quantity));
    }
}
