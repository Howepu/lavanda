package com.omstu.bouquetservice.client;

import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.Data;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;
import java.util.List;
import java.util.Optional;

@Slf4j
@Component
public class InventoryClient {

    private final String inventoryUrl;
    private final HttpClient httpClient;
    private final ObjectMapper objectMapper;

    public InventoryClient(
            @Value("${services.inventory.url}") String inventoryUrl
    ) {
        this.inventoryUrl = inventoryUrl;
        this.objectMapper = new ObjectMapper();
        this.httpClient = HttpClient.newBuilder()
                .version(HttpClient.Version.HTTP_1_1)
                .connectTimeout(Duration.ofSeconds(5))
                .build();
        log.info("InventoryClient initialized. URL: {}", inventoryUrl);
    }

    /**
     * Получает эффективную цену цветка с учётом скидки за свежесть.
     */
    public Optional<EffectivePriceResponse> getEffectivePrice(Long materialId) {
        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(inventoryUrl + "/api/floristic-products/" + materialId + "/effective-price"))
                    .GET()
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                EffectivePriceResponse dto = objectMapper.readValue(response.body(), EffectivePriceResponse.class);
                log.debug("Effective price for material {}: {} → {} ({}% off)",
                        materialId, dto.getOriginalPrice(), dto.getEffectivePrice(), dto.getDiscountPercentage());
                return Optional.of(dto);
            } else {
                log.warn("Inventory service returned {} for material {}", response.statusCode(), materialId);
                return Optional.empty();
            }
        } catch (Exception e) {
            log.warn("Failed to get effective price for material {}: {}", materialId, e.getMessage());
            return Optional.empty();
        }
    }

    /**
     * Получает FEFO-план распределения партий для указанного количества цветов.
     */
    public Optional<FefoAllocationPlanResponse> getFefoAllocationPlan(Long materialId, Integer quantity) {
        if (quantity == null || quantity <= 0) {
            return Optional.empty();
        }

        try {
            HttpRequest request = HttpRequest.newBuilder()
                    .uri(URI.create(inventoryUrl + "/api/floristic-products/" + materialId + "/fefo-plan?quantity=" + quantity))
                    .GET()
                    .timeout(Duration.ofSeconds(10))
                    .build();

            HttpResponse<String> response = httpClient.send(request, HttpResponse.BodyHandlers.ofString());

            if (response.statusCode() == 200) {
                FefoAllocationPlanResponse dto = objectMapper.readValue(response.body(), FefoAllocationPlanResponse.class);
                log.debug("FEFO plan for material {}: requested={}, fulfilled={}, shortage={}",
                        materialId, dto.getRequestedQuantity(), dto.getFulfilledQuantity(), dto.getShortageQuantity());
                return Optional.of(dto);
            } else {
                log.warn("Inventory service returned {} for FEFO plan of material {}", response.statusCode(), materialId);
                return Optional.empty();
            }
        } catch (Exception e) {
            log.warn("Failed to get FEFO plan for material {}: {}", materialId, e.getMessage());
            return Optional.empty();
        }
    }

    @Data
    public static class EffectivePriceResponse {
        private Long productId;
        private String productName;
        private BigDecimal originalPrice;
        private Integer discountPercentage;
        private BigDecimal effectivePrice;
        private String discountSource;
    }

    @Data
    public static class FefoAllocationPlanResponse {
        private Long productId;
        private String productName;
        private Integer requestedQuantity;
        private Integer availableQuantity;
        private Integer fulfilledQuantity;
        private Integer shortageQuantity;
        private Boolean fullyAllocated;
        private String selectionPolicy;
        private List<FefoBatchAllocationResponse> batchAllocations;
    }

    @Data
    public static class FefoBatchAllocationResponse {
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
}
