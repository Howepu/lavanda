package com.omstu.bouquetservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * Ингредиент букета - связь с сырьем из inventory-service
 */
@Entity
@Table(name = "bouquet_ingredients")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetIngredient {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bouquet_template_id", nullable = false)
    private BouquetTemplate bouquetTemplate;

    /**
     * ID сырья из inventory-service (FloristicProduct)
     */
    @Column(name = "material_id", nullable = false)
    private Long materialId;

    /**
     * Название материала (кэшируется для отображения без запроса в inventory)
     */
    @Column(name = "material_name")
    private String materialName;

    /**
     * Артикул материала
     */
    @Column(name = "material_article")
    private String materialArticle;

    /**
     * Тип ингредиента
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "ingredient_type")
    private IngredientType ingredientType;

    /**
     * Количество ингредиента в букете
     */
    @Column(nullable = false, precision = 10, scale = 2)
    private BigDecimal quantity;

    /**
     * Единица измерения (шт, м, см)
     */
    @Column(name = "measurement_unit")
    private String measurementUnit;

    /**
     * Цена за единицу (кэшируется из inventory)
     */
    @Column(name = "unit_price", precision = 10, scale = 2)
    private BigDecimal unitPrice;

    /**
     * Общая стоимость ингредиента (quantity * unitPrice)
     */
    @Column(name = "total_price", precision = 10, scale = 2)
    private BigDecimal totalPrice;

    /**
     * Можно ли заменить на аналог
     */
    @Column(name = "is_substitutable")
    private Boolean isSubstitutable = false;

    /**
     * Примечание (например, "можно заменить на белую розу")
     */
    private String notes;

    @PrePersist
    @PreUpdate
    protected void calculateTotalPrice() {
        if (quantity != null && unitPrice != null) {
            this.totalPrice = quantity.multiply(unitPrice);
        }
    }
}

