package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

/**
 * @deprecated Продублировано в bouquet-service. Будет удалено.
 * @see com.omstu.inventoryservice.model.BouquetTemplate
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@Entity
@Table(name = "bouquet_template_items")
@Data
@NoArgsConstructor
@AllArgsConstructor
public class BouquetTemplateItem {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "bouquet_template_id", nullable = false)
    private BouquetTemplate bouquetTemplate;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private Integer quantity;
}
