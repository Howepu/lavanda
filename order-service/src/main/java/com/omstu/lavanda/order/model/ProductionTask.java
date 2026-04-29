package com.omstu.lavanda.order.model;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.EnumType;
import jakarta.persistence.Enumerated;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.OneToOne;
import jakarta.persistence.Table;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.OnDelete;
import org.hibernate.annotations.OnDeleteAction;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.Objects;

/**
 * Производственное задание, синхронизированное с заказом.
 */
@Entity
@Table(name = "production_tasks")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class ProductionTask {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "order_id", nullable = false, unique = true)
    @OnDelete(action = OnDeleteAction.CASCADE)
    private Order order;

    @Enumerated(EnumType.STRING)
    @Column(name = "order_status", nullable = false, length = 50)
    private OrderStatus orderStatus;

    @Enumerated(EnumType.STRING)
    @Column(name = "task_status", nullable = false, length = 50)
    private ProductionTaskStatus taskStatus;

    @Column(name = "order_number", nullable = false, length = 100)
    private String orderNumber;

    @Column(name = "customer_name", nullable = false, length = 150)
    private String customerName;

    @Column(name = "customer_phone", length = 50)
    private String customerPhone;

    @Column(name = "delivery_date")
    private LocalDateTime deliveryDate;

    @Column(name = "total_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal totalAmount;

    @Column(name = "final_amount", nullable = false, precision = 10, scale = 2)
    private BigDecimal finalAmount;

    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    @Column(name = "task_description", columnDefinition = "TEXT")
    private String taskDescription;

    @Column(name = "assigned_florist_id")
    private Long assignedFloristId;

    @Column(name = "reserved_at")
    private LocalDateTime reservedAt;

    @Column(name = "started_at")
    private LocalDateTime startedAt;

    @Column(name = "completed_at")
    private LocalDateTime completedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    public void syncFromOrder(Order sourceOrder) {
        if (sourceOrder == null) {
            return;
        }

        this.order = sourceOrder;
        this.orderNumber = sourceOrder.getOrderNumber();
        this.customerName = sourceOrder.getCustomerName();
        this.customerPhone = sourceOrder.getCustomerPhone();
        this.deliveryDate = sourceOrder.getDeliveryDate();
        this.totalAmount = sourceOrder.getTotalAmount();
        this.finalAmount = sourceOrder.getFinalAmount();
        this.notes = sourceOrder.getNotes();
        this.taskDescription = buildTaskDescription(sourceOrder);
        this.assignedFloristId = sourceOrder.getAssignedFloristId();
        this.orderStatus = sourceOrder.getStatus();
        this.taskStatus = resolveTaskStatus(sourceOrder);

        LocalDateTime now = LocalDateTime.now();
        if (taskStatus == ProductionTaskStatus.ASSIGNED && reservedAt == null) {
            reservedAt = now;
        }
        if ((taskStatus == ProductionTaskStatus.IN_PROGRESS || taskStatus == ProductionTaskStatus.READY || taskStatus == ProductionTaskStatus.COMPLETED)
                && reservedAt == null) {
            reservedAt = now;
        }
        if ((taskStatus == ProductionTaskStatus.IN_PROGRESS || taskStatus == ProductionTaskStatus.READY || taskStatus == ProductionTaskStatus.COMPLETED)
                && startedAt == null) {
            startedAt = now;
        }
        if ((taskStatus == ProductionTaskStatus.READY || taskStatus == ProductionTaskStatus.COMPLETED)
                && completedAt == null) {
            completedAt = now;
        }
    }

    private String buildTaskDescription(Order sourceOrder) {
        if (sourceOrder.getItems() == null || sourceOrder.getItems().isEmpty()) {
            return "Собрать заказ без позиций";
        }

        List<OrderItem> orderItems = sourceOrder.getItems().stream()
                .filter(Objects::nonNull)
                .toList();

        if (orderItems.isEmpty()) {
            return "Собрать заказ без позиций";
        }

        int visibleItems = Math.min(orderItems.size(), 3);
        List<String> itemSummaries = new ArrayList<>(visibleItems);
        for (int index = 0; index < visibleItems; index++) {
            itemSummaries.add(formatTaskItem(orderItems.get(index)));
        }

        StringBuilder description = new StringBuilder("Собрать: ")
                .append(String.join(", ", itemSummaries));

        if (orderItems.size() > visibleItems) {
            description.append(", +").append(orderItems.size() - visibleItems).append(" поз.");
        }

        if (sourceOrder.getNotes() != null && !sourceOrder.getNotes().isBlank()) {
            description.append(" | Комментарий: ").append(sourceOrder.getNotes().trim());
        }

        return description.toString();
    }

    private String formatTaskItem(OrderItem item) {
        String quantity = item.getQuantity() == null
                ? "1"
                : item.getQuantity().stripTrailingZeros().toPlainString();
        String productName = item.getProductName() == null || item.getProductName().isBlank()
                ? "без названия"
                : item.getProductName().trim();

        return quantity + "x " + productName;
    }

    private ProductionTaskStatus resolveTaskStatus(Order sourceOrder) {
        if (sourceOrder.getStatus() == null) {
            return ProductionTaskStatus.PENDING;
        }

        return switch (sourceOrder.getStatus()) {
            case NEW, CONFIRMED -> sourceOrder.getAssignedFloristId() != null
                    ? ProductionTaskStatus.ASSIGNED
                    : ProductionTaskStatus.PENDING;
            case IN_PROGRESS -> ProductionTaskStatus.IN_PROGRESS;
            case READY -> ProductionTaskStatus.READY;
            case OUT_FOR_DELIVERY, DELIVERED, RETURNED -> ProductionTaskStatus.COMPLETED;
            case CANCELLED -> ProductionTaskStatus.CANCELLED;
        };
    }
}