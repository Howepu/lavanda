package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.service.AnalyticsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/analytics")
@RequiredArgsConstructor
public class AnalyticsController {

    private final AnalyticsService analyticsService;

    @GetMapping("/inventory-summary")
    public ResponseEntity<Map<String, Integer>> getInventoryStatusSummary() {
        return ResponseEntity.ok(analyticsService.getInventoryStatusSummary());
    }

    @GetMapping("/floristic")
    public ResponseEntity<Map<String, Object>> getFloristicProductAnalytics() {
        return ResponseEntity.ok(analyticsService.getFloristicProductAnalytics());
    }

    @GetMapping("/inventory-value")
    public ResponseEntity<Map<String, BigDecimal>> calculateInventoryValue() {
        return ResponseEntity.ok(analyticsService.calculateInventoryValue());
    }

    @GetMapping("/bouquet-profit")
    public ResponseEntity<Map<String, Object>> getBouquetProfitAnalytics() {
        return ResponseEntity.ok(analyticsService.getBouquetProfitAnalytics());
    }

    @PostMapping("/calculate-bouquet-price")
    public ResponseEntity<BigDecimal> calculateBouquetPrice(
            @RequestParam List<Long> productIds,
            @RequestParam List<Integer> quantities,
            @RequestParam(defaultValue = "0") BigDecimal laborCost,
            @RequestParam(defaultValue = "30") BigDecimal markupPercentage) {
        
        return ResponseEntity.ok(
                analyticsService.calculateBouquetPrice(productIds, quantities, laborCost, markupPercentage));
    }
}
