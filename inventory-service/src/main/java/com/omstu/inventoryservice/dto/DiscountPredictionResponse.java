package com.omstu.inventoryservice.dto;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import com.fasterxml.jackson.annotation.JsonProperty;
import lombok.AllArgsConstructor;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.util.Map;

@Data
@NoArgsConstructor
@AllArgsConstructor
@JsonIgnoreProperties(ignoreUnknown = true)
public class DiscountPredictionResponse {

    @JsonProperty("optimal_discount")
    private Integer optimalDiscount;

    @JsonProperty("confidence_low")
    private Integer confidenceLow;

    @JsonProperty("confidence_high")
    private Integer confidenceHigh;

    @JsonProperty("rule_based_discount")
    private Integer ruleBasedDiscount;

    @JsonProperty("model_name")
    private String modelName;

    @JsonProperty("features_used")
    private Map<String, Object> featuresUsed;

    @JsonProperty("data_source")
    private String dataSource;
}
