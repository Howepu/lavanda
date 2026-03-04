package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

/**
 * @deprecated Продублировано в bouquet-service. Будет удалено.
 * @see com.omstu.inventoryservice.model.Bouquet
 */
@Deprecated(since = "1.1.0", forRemoval = true)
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

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "product_id", nullable = false)
    private Product product;

    @Column(nullable = false)
    private Integer quantity;
    
    @Column(name = "item_price")
    private BigDecimal itemPrice;
}
