package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.util.ArrayList;
import java.util.List;

/**
 * @deprecated Продублировано в bouquet-service (более полная модель с категориями, ингредиентами, ценообразованием).
 * Будет удалено в следующей версии.
 * @see <a href="http://localhost:8085/bouquet-service/api/bouquet-templates">Bouquet Template API</a>
 */
@Deprecated(since = "1.1.0", forRemoval = true)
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
