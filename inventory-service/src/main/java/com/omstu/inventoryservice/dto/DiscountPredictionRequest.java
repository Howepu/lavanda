package com.omstu.inventoryservice.dto;

import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class DiscountPredictionRequest {

    @JsonProperty("freshness_percentage")
    private Double freshnessPercentage;

    @JsonProperty("temperature")
    private Double temperature;

    @JsonProperty("humidity")
    private Double humidity;

    @JsonProperty("stock_quantity")
    private Integer stockQuantity;

    @JsonProperty("days_remaining")
    private Double daysRemaining;

    @JsonProperty("flower_id")
    private Long flowerId;

    @JsonProperty("flower_category")
    private String flowerCategory;
}
