package com.omstu.inventoryservice.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Entity
@DiscriminatorValue("FloristicProduct")
@Data
@NoArgsConstructor
@AllArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class FloristicProduct extends Product {

    @Enumerated(EnumType.STRING)
    @Column(name = "measurement_unit")
    private MeasurementUnit measurementUnit;

    @Enumerated(EnumType.STRING)
    private Season season;

    @Column(name = "freshness_days")
    private Integer freshnessDays;
    
    @Column(name = "min_stock")
    private BigDecimal minStock;
    
    @Column(name = "is_seasonal")
    private Boolean isSeasonal = false;
}
