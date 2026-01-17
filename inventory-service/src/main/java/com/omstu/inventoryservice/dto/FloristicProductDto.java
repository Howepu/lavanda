package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.MeasurementUnit;
import com.omstu.inventoryservice.model.Season;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import lombok.Data;
import lombok.EqualsAndHashCode;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@NoArgsConstructor
@EqualsAndHashCode(callSuper = true)
public class FloristicProductDto extends ProductDto {
    
    @NotNull(message = "Measurement unit cannot be null")
    private MeasurementUnit measurementUnit;
    
    private Season season = Season.ALL_YEAR;
    
    @Min(value = 0, message = "Freshness days must be non-negative")
    private Integer freshnessDays;
    
    @NotNull(message = "Minimum stock cannot be null")
    private BigDecimal minStock;
    
    private Boolean isSeasonal = false;
}
