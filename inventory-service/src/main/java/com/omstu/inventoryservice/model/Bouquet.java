package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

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

    private String description;

    @Column(name = "total_price")
    private BigDecimal totalPrice;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "template_id")
    private BouquetTemplate template;
    
    @Column(name = "is_custom")
    private Boolean isCustom = false;

    @OneToMany(cascade = CascadeType.ALL, mappedBy = "bouquet", orphanRemoval = true)
    private List<BouquetItem> items = new ArrayList<>();
}
