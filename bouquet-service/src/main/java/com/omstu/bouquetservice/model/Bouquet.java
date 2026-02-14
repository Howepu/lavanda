package com.omstu.bouquetservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Собранный букет - конкретный экземпляр на основе шаблона или кастомный
 */
@Entity
@Table(name = "bouquets")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class Bouquet {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(length = 1000)
    private String description;

    /**
     * Шаблон, на основе которого собран букет (может быть null для кастомных)
     */
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "template_id")
    private BouquetTemplate template;

    /**
     * Кастомный букет (без шаблона)
     */
    @Column(name = "is_custom")
    private Boolean isCustom = false;

    /**
     * Итоговая цена букета
     */
    @Column(name = "total_price", precision = 10, scale = 2)
    private BigDecimal totalPrice;

    /**
     * Себестоимость
     */
    @Column(name = "cost_price", precision = 10, scale = 2)
    private BigDecimal costPrice;

    /**
     * ID заказа (из order-service)
     */
    @Column(name = "order_id")
    private Long orderId;

    /**
     * ID флориста, собравшего букет
     */
    @Column(name = "florist_id")
    private Long floristId;

    @Enumerated(EnumType.STRING)
    private BouquetStatus status = BouquetStatus.PENDING;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "assembled_at")
    private LocalDateTime assembledAt;

    /**
     * Конкретные ингредиенты этого букета
     */
    @OneToMany(cascade = CascadeType.ALL, mappedBy = "bouquet", orphanRemoval = true)
    private List<BouquetItem> items = new ArrayList<>();
}

