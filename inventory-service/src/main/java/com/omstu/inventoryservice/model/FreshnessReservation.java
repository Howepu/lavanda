package com.omstu.inventoryservice.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

@Entity
@Table(name = "freshness_reservations")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class FreshnessReservation {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "freshness_id", nullable = false)
    private FreshnessCalendar freshness;

    @Column(name = "reference_type", nullable = false, length = 100)
    private String referenceType;

    @Column(name = "reference_id", nullable = false)
    private Long referenceId;

    @Column(name = "reserved_quantity", nullable = false)
    private Integer reservedQuantity;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false, length = 50)
    private FreshnessReservationStatus status = FreshnessReservationStatus.ACTIVE;

    @Column(name = "reason", columnDefinition = "TEXT")
    private String reason;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @CreationTimestamp
    @Column(name = "reserved_at", nullable = false, updatable = false)
    private LocalDateTime reservedAt;

    @Column(name = "released_at")
    private LocalDateTime releasedAt;

    @Column(name = "consumed_at")
    private LocalDateTime consumedAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        if (status == null) {
            status = FreshnessReservationStatus.ACTIVE;
        }
    }

    public void markReleased(String reason) {
        markReleased(reservedQuantity, reason);
    }

    public void markConsumed(String reason) {
        markConsumed(reservedQuantity, reason);
    }

    public void markWrittenOff(String reason) {
        markWrittenOff(reservedQuantity, reason);
    }

    public void markReleased(int amount, String reason) {
        this.status = FreshnessReservationStatus.RELEASED;
        this.releasedAt = LocalDateTime.now();
        appendNotes("Резерв снят", amount, reason);
    }

    public void markConsumed(int amount, String reason) {
        this.status = FreshnessReservationStatus.CONSUMED;
        this.consumedAt = LocalDateTime.now();
        appendNotes("Резерв потреблен", amount, reason);
    }

    public void markWrittenOff(int amount, String reason) {
        this.status = FreshnessReservationStatus.WRITTEN_OFF;
        appendNotes("Резерв списан", amount, reason);
    }

    public void consumeReservedQuantity(int amount, String reason) {
        validateAmount(amount);

        if (amount > reservedQuantity) {
            throw new IllegalArgumentException("Cannot consume more than reserved quantity");
        }

        reservedQuantity = reservedQuantity - amount;
        if (reservedQuantity == 0) {
            markConsumed(amount, reason);
        } else {
            appendNotes("Частично потреблено из резерва", amount, reason);
        }
    }

    public void releaseReservedQuantity(int amount, String reason) {
        validateAmount(amount);

        if (amount > reservedQuantity) {
            throw new IllegalArgumentException("Cannot release more than reserved quantity");
        }

        reservedQuantity = reservedQuantity - amount;
        if (reservedQuantity == 0) {
            markReleased(amount, reason);
        } else {
            appendNotes("Частично снят резерв", amount, reason);
        }
    }

    public void writeOffReservedQuantity(int amount, String reason) {
        validateAmount(amount);

        if (amount > reservedQuantity) {
            throw new IllegalArgumentException("Cannot write off more than reserved quantity");
        }

        reservedQuantity = reservedQuantity - amount;
        if (reservedQuantity == 0) {
            markWrittenOff(amount, reason);
        } else {
            appendNotes("Частично списан резерв", amount, reason);
        }
    }

    private void appendNotes(String action, int amount, String reason) {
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

    private void validateAmount(int amount) {
        if (amount <= 0) {
            throw new IllegalArgumentException("Amount must be greater than zero");
        }
    }
}