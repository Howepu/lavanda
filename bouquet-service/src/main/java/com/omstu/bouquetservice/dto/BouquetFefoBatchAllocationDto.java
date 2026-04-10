package com.omstu.bouquetservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class BouquetFefoBatchAllocationDto {
    private Integer sequence;
    private Long freshnessId;
    private Long flowerId;
    private String flowerName;
    private String batchNumber;
    private Integer availableQuantity;
    private Integer allocatedQuantity;
    private Integer remainingQuantityAfterAllocation;
    private String deliveryDate;
    private String expiryDate;
    private String freshnessStatus;
    private Integer discountPercentage;
}