package com.omstu.bouquetservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Элемент собранного букета (конкретное использование материала)
 */
@Entity
@Table(name = "bouquet_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bouquet_id", nullable = false)
    private Bouquet bouquet;

    /**
     * ID сырья из inventory-service
     */
    @Column(name = "material_id", nullable = false)
    private Long materialId;

    /**
     * Название материала
     */
    @Column(name = "material_name")
    private String materialName;

    /**
     * Тип ингредиента
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "ingredient_type")
    private IngredientType ingredientType;

    /**
     * Использованное количество
     */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal quantity;

    /**
     * Цена за единицу на момент сборки
     */
    @Column(name = "unit_price", precision = 10, scale = 2)
    private BigDecimal unitPrice;

    /**
     * Общая стоимость
     */
    @Column(name = "total_price", precision = 10, scale = 2)
    private BigDecimal totalPrice;

    @PrePersist
    @PreUpdate
    protected void calculateTotalPrice() {
        if (quantity != null && unitPrice != null) {
            this.totalPrice = quantity.multiply(unitPrice);
        }
    }
}

