package com.omstu.inventoryservice.dto;

import com.omstu.inventoryservice.model.FreshnessStatus;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDate;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FefoBatchAllocationDto {
    private Integer sequence;
    private Long freshnessId;
    private Long flowerId;
    private String flowerName;
    private String batchNumber;
    private Integer availableQuantity;
    private Integer allocatedQuantity;
    private Integer remainingQuantityAfterAllocation;
    private LocalDate deliveryDate;
    private LocalDate expiryDate;
    private FreshnessStatus freshnessStatus;
    private Integer discountPercentage;
}