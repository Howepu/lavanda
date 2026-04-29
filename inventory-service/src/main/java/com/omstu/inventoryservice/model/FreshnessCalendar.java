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

    @Column(name = "received_quantity")
    private Integer receivedQuantity;

    @Column(name = "consumed_quantity")
    private Integer consumedQuantity = 0;

    @Column(name = "written_off_quantity")
    private Integer writtenOffQuantity = 0;

    @Column(name = "reserved_quantity")
    private Integer reservedQuantity = 0;

    @Column(name = "delivery_date", nullable = false)
    private LocalDate deliveryDate;

    @Column(name = "expiry_date", nullable = false)
    private LocalDate expiryDate;

    @Enumerated(EnumType.STRING)
    @Column(name = "freshness_status", nullable = false, length = 50)
    private FreshnessStatus freshnessStatus = FreshnessStatus.FRESH;

    @Enumerated(EnumType.STRING)
    @Column(name = "lifecycle_status", nullable = false, length = 50)
    private BatchLifecycleStatus lifecycleStatus = BatchLifecycleStatus.RECEIVED;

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

    @Column(name = "closed_at")
    private LocalDateTime closedAt;

    @Column(name = "closure_reason", columnDefinition = "TEXT")
    private String closureReason;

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
        if (receivedQuantity == null) {
            receivedQuantity = quantity;
        }
        if (consumedQuantity == null) {
            consumedQuantity = 0;
        }
        if (writtenOffQuantity == null) {
            writtenOffQuantity = 0;
        }
        if (reservedQuantity == null) {
            reservedQuantity = 0;
        }
        if (freshnessStatus == null) {
            updateFreshnessStatus();
        } else {
            refreshLifecycleStatus();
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

        refreshLifecycleStatus();
    }

    /**
     * Потребляет часть партии по FEFO/заказу.
     */
    public void consumeQuantity(int requestedQuantity, String reason) {
        validateRequestedQuantity(requestedQuantity);

        int availableQuantity = getAvailableQuantity();
        if (requestedQuantity > availableQuantity) {
            throw new IllegalArgumentException("Cannot consume more than available quantity");
        }

        quantity = safe(quantity) - requestedQuantity;
        consumedQuantity = safe(consumedQuantity) + requestedQuantity;
        appendLifecycleNote("Потреблено", requestedQuantity, reason);

        if (quantity <= 0) {
            closeBatch(false, reason);
        } else {
            isSold = false;
            soldDate = null;
            closedAt = null;
            closureReason = null;
        }

        refreshLifecycleStatus();
    }

    /**
     * Списывает часть партии.
     */
    public void writeOffQuantity(int requestedQuantity, String reason) {
        validateRequestedQuantity(requestedQuantity);

        int availableQuantity = getAvailableQuantity();
        if (requestedQuantity > availableQuantity) {
            throw new IllegalArgumentException("Cannot write off more than available quantity");
        }

        quantity = safe(quantity) - requestedQuantity;
        writtenOffQuantity = safe(writtenOffQuantity) + requestedQuantity;
        appendLifecycleNote("Списано", requestedQuantity, reason);

        if (quantity <= 0) {
            closeBatch(true, reason);
        } else {
            isSold = false;
            soldDate = null;
            closedAt = null;
            closureReason = null;
        }

        refreshLifecycleStatus();
    }

    /**
     * Возвращает остаток партии.
     */
    public int getAvailableQuantity() {
        return Math.max(0, safe(quantity) - safe(reservedQuantity));
    }

    /**
     * Резервирует часть партии под производственное задание.
     */
    public void reserveQuantity(int requestedQuantity, String reason) {
        validateRequestedQuantity(requestedQuantity);

        int availableQuantity = getAvailableQuantity();
        if (requestedQuantity > availableQuantity) {
            throw new IllegalArgumentException("Cannot reserve more than available quantity");
        }

        reservedQuantity = safe(reservedQuantity) + requestedQuantity;
        appendLifecycleNote("Зарезервировано", requestedQuantity, reason);
        refreshLifecycleStatus();
    }

    /**
     * Снимает резерв без потребления партии.
     */
    public void releaseReservedQuantity(int requestedQuantity, String reason) {
        validateRequestedQuantity(requestedQuantity);

        int currentReservedQuantity = safe(reservedQuantity);
        if (requestedQuantity > currentReservedQuantity) {
            throw new IllegalArgumentException("Cannot release more than reserved quantity");
        }

        reservedQuantity = currentReservedQuantity - requestedQuantity;
        appendLifecycleNote("Резерв снят", requestedQuantity, reason);
        refreshLifecycleStatus();
    }

    /**
     * Потребляет ранее зарезервированную часть партии.
     */
    public void consumeReservedQuantity(int requestedQuantity, String reason) {
        validateRequestedQuantity(requestedQuantity);

        int currentReservedQuantity = safe(reservedQuantity);
        if (requestedQuantity > currentReservedQuantity) {
            throw new IllegalArgumentException("Cannot consume more than reserved quantity");
        }

        int availableQuantity = safe(quantity);
        if (requestedQuantity > availableQuantity) {
            throw new IllegalArgumentException("Cannot consume more than available quantity");
        }

        quantity = availableQuantity - requestedQuantity;
        reservedQuantity = currentReservedQuantity - requestedQuantity;
        consumedQuantity = safe(consumedQuantity) + requestedQuantity;
        appendLifecycleNote("Потреблено по резерву", requestedQuantity, reason);

        if (quantity <= 0) {
            closeBatch(false, reason);
        }

        refreshLifecycleStatus();
    }

    /**
     * Списывает ранее зарезервированную часть партии.
     */
    public void writeOffReservedQuantity(int requestedQuantity, String reason) {
        validateRequestedQuantity(requestedQuantity);

        int currentReservedQuantity = safe(reservedQuantity);
        if (requestedQuantity > currentReservedQuantity) {
            throw new IllegalArgumentException("Cannot write off more than reserved quantity");
        }

        int availableQuantity = safe(quantity);
        if (requestedQuantity > availableQuantity) {
            throw new IllegalArgumentException("Cannot write off more than available quantity");
        }

        quantity = availableQuantity - requestedQuantity;
        reservedQuantity = currentReservedQuantity - requestedQuantity;
        writtenOffQuantity = safe(writtenOffQuantity) + requestedQuantity;
        appendLifecycleNote("Списано по резерву", requestedQuantity, reason);

        if (quantity <= 0) {
            closeBatch(true, reason);
        }

        refreshLifecycleStatus();
    }

    /**
     * Пересчитывает жизненный цикл партии на основе текущих количеств и свежести.
     */
    public void refreshLifecycleStatus() {
        int consumed = safe(consumedQuantity);
        int writtenOff = safe(writtenOffQuantity);

        if (safe(quantity) <= 0 && (consumed > 0 || writtenOff > 0)) {
            if (writtenOff > 0 && consumed == 0) {
                lifecycleStatus = BatchLifecycleStatus.WRITTEN_OFF;
            } else if (consumed > 0 && writtenOff == 0) {
                lifecycleStatus = BatchLifecycleStatus.CONSUMED;
            } else {
                lifecycleStatus = consumed >= writtenOff
                        ? BatchLifecycleStatus.CONSUMED
                        : BatchLifecycleStatus.WRITTEN_OFF;
            }

            isSold = true;
            if (soldDate == null) {
                soldDate = LocalDate.now();
            }
            if (closedAt == null) {
                closedAt = LocalDateTime.now();
            }
            return;
        }

        if (freshnessStatus == FreshnessStatus.EXPIRED) {
            lifecycleStatus = BatchLifecycleStatus.EXPIRED;
            return;
        }

        if (consumed > 0 && writtenOff > 0) {
            lifecycleStatus = BatchLifecycleStatus.PARTIALLY_WRITTEN_OFF;
        } else if (consumed > 0) {
            lifecycleStatus = BatchLifecycleStatus.PARTIALLY_CONSUMED;
        } else if (writtenOff > 0) {
            lifecycleStatus = BatchLifecycleStatus.PARTIALLY_WRITTEN_OFF;
        } else {
            lifecycleStatus = BatchLifecycleStatus.RECEIVED;
        }
    }

    private void validateRequestedQuantity(int requestedQuantity) {
        if (requestedQuantity <= 0) {
            throw new IllegalArgumentException("Requested quantity must be greater than zero");
        }
    }

    private void closeBatch(boolean writtenOff, String reason) {
        isSold = true;
        soldDate = LocalDate.now();
        closedAt = LocalDateTime.now();
        closureReason = reason;
        reservedQuantity = 0;
        if (writtenOff) {
            lifecycleStatus = BatchLifecycleStatus.WRITTEN_OFF;
        } else {
            lifecycleStatus = BatchLifecycleStatus.CONSUMED;
        }
    }

    private void appendLifecycleNote(String action, int amount, String reason) {
        StringBuilder builder = new StringBuilder(action)
                .append(": ")
                .append(amount);

        if (reason != null && !reason.isBlank()) {
            builder.append(" (").append(reason).append(")");
        }

        if (notes == null || notes.isBlank()) {
            notes = builder.toString();
        } else {
            notes = notes + "; " + builder;
        }
    }

    private int safe(Integer value) {
        return value != null ? value : 0;
    }

    /**
     * Рассчитывает рекомендуемую скидку на основе свежести (плавная шкала).
     * Свежесть > 85%: 0%
     * Свежесть 71-85%: 5% (ранняя уценка)
     * Свежесть 56-70%: 10%
     * Свежесть 41-55%: 20%
     * Свежесть 26-40%: 30%
     * Свежесть <= 25%: 50%
     */
    public int calculateRecommendedDiscount() {
        int freshnessPercentage = calculateFreshnessPercentage();
        
        if (freshnessPercentage <= 25) {
            return 50;
        } else if (freshnessPercentage <= 40) {
            return 30;
        } else if (freshnessPercentage <= 55) {
            return 20;
        } else if (freshnessPercentage <= 70) {
            return 10;
        } else if (freshnessPercentage <= 85) {
            return 5;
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
