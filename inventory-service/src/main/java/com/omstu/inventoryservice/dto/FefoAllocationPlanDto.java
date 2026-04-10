package com.omstu.inventoryservice.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class FefoAllocationPlanDto {
    private Long productId;
    private String productName;
    private Integer requestedQuantity;
    private Integer availableQuantity;
    private Integer fulfilledQuantity;
    private Integer shortageQuantity;
    private Boolean fullyAllocated;
    private String selectionPolicy;
    private List<FefoBatchAllocationDto> batchAllocations;
}