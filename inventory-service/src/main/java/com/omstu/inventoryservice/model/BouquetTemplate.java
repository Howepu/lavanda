package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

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

    private String description;

    @Column(name = "base_price")
    private BigDecimal basePrice;

    @Column(name = "rating")
    private Double rating;

    @OneToMany(cascade = CascadeType.ALL, mappedBy = "bouquetTemplate", orphanRemoval = true)
    private List<BouquetTemplateItem> items = new ArrayList<>();
}
