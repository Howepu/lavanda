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
 * Шаблон букета - готовый продукт с рецептурой из сырья
 */
@Entity
@Table(name = "bouquet_templates")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetTemplate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(name = "article_number", unique = true)
    private String articleNumber;

    @Column(length = 2000)
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "category_id")
    private BouquetCategory category;

    /**
     * Базовая цена букета (может автоматически рассчитываться из себестоимости + наценка)
     */
    @Column(name = "base_price", precision = 10, scale = 2)
    private BigDecimal basePrice;

    /**
     * Себестоимость (сумма стоимости всех ингредиентов)
     */
    @Column(name = "cost_price", precision = 10, scale = 2)
    private BigDecimal costPrice;

    /**
     * Наценка в процентах
     */
    @Column(name = "markup_percent", precision = 5, scale = 2)
    private BigDecimal markupPercent = BigDecimal.valueOf(50);

    /**
     * Рейтинг популярности
     */
    private Double rating = 0.0;

    /**
     * Количество продаж
     */
    @Column(name = "sales_count")
    private Integer salesCount = 0;

    /**
     * Время сборки в минутах
     */
    @Column(name = "assembly_time_minutes")
    private Integer assemblyTimeMinutes;

    /**
     * Уровень сложности сборки (1-5)
     */
    @Column(name = "complexity_level")
    private Integer complexityLevel = 1;

    /**
     * URL изображения
     */
    @Column(name = "image_url")
    private String imageUrl;

    /**
     * Активен ли шаблон (доступен для заказа)
     */
    @Column(name = "is_active")
    private Boolean isActive = true;

    /**
     * Сезонный букет
     */
    @Column(name = "is_seasonal")
    private Boolean isSeasonal = false;

    @Enumerated(EnumType.STRING)
    private Season season;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "updated_at")
    private LocalDateTime updatedAt = LocalDateTime.now();

    /**
     * Ингредиенты букета (рецептура)
     */
    @OneToMany(cascade = CascadeType.ALL, mappedBy = "bouquetTemplate", orphanRemoval = true)
    private List<BouquetIngredient> ingredients = new ArrayList<>();

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    /**
     * Рассчитать себестоимость на основе ингредиентов
     */
    public BigDecimal calculateCostPrice() {
        return ingredients.stream()
                .map(BouquetIngredient::getTotalPrice)
                .filter(price -> price != null)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
    }

    /**
     * Рассчитать рекомендованную цену с учетом наценки
     */
    public BigDecimal calculateRecommendedPrice() {
        if (costPrice == null || markupPercent == null) {
            return basePrice;
        }
        BigDecimal markup = costPrice.multiply(markupPercent).divide(BigDecimal.valueOf(100));
        return costPrice.add(markup);
    }
}

