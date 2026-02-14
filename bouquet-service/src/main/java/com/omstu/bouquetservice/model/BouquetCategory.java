package com.omstu.bouquetservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * Категория букетов (Свадебные, Праздничные, Повседневные и т.д.)
 */
@Entity
@Table(name = "bouquet_categories")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetCategory {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, unique = true)
    private String name;

    private String description;

    @Column(name = "sort_order")
    private Integer sortOrder = 0;

    @Column(name = "is_active")
    private Boolean isActive = true;

    @OneToMany(mappedBy = "category", cascade = CascadeType.ALL)
    private List<BouquetTemplate> templates = new ArrayList<>();
}

