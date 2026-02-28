package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class EffectivePriceDto {
    private Long productId;
    private String productName;
    private BigDecimal originalPrice;
    private Integer discountPercentage;
    private BigDecimal effectivePrice;
    private String discountSource;
}
