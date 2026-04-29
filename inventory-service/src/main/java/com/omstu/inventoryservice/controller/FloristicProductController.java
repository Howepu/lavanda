package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.EffectivePriceDto;
import com.omstu.inventoryservice.dto.FefoAllocationPlanDto;
import com.omstu.inventoryservice.dto.FloristicProductDto;
import com.omstu.inventoryservice.dto.FefoConsumeRequestDto;
import com.omstu.inventoryservice.model.MeasurementUnit;
import com.omstu.inventoryservice.model.Season;
import com.omstu.inventoryservice.service.FloristicProductService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/floristic-products")
@RequiredArgsConstructor
public class FloristicProductController {

    private final FloristicProductService floristicProductService;

    @GetMapping
    public ResponseEntity<List<FloristicProductDto>> getAllFloristicProducts() {
        return ResponseEntity.ok(floristicProductService.getAllFloristicProducts());
    }

    @GetMapping("/paged")
    public ResponseEntity<Page<FloristicProductDto>> getPagedFloristicProducts(
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return ResponseEntity.ok(floristicProductService.getAllFloristicProducts(pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<FloristicProductDto> getFloristicProductById(@PathVariable Long id) {
        return ResponseEntity.ok(floristicProductService.getFloristicProductById(id));
    }

    @GetMapping("/article/{articleNumber}")
    public ResponseEntity<FloristicProductDto> getFloristicProductByArticleNumber(@PathVariable String articleNumber) {
        return ResponseEntity.ok(floristicProductService.getFloristicProductByArticleNumber(articleNumber));
    }

    @GetMapping("/season/{season}")
    public ResponseEntity<List<FloristicProductDto>> getFloristicProductsBySeason(@PathVariable Season season) {
        return ResponseEntity.ok(floristicProductService.getFloristicProductsBySeason(season));
    }

    @GetMapping("/season/{season}/paged")
    public ResponseEntity<Page<FloristicProductDto>> getPagedFloristicProductsBySeason(
            @PathVariable Season season,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return ResponseEntity.ok(floristicProductService.getFloristicProductsBySeason(season, pageable));
    }

    @GetMapping("/seasonal")
    public ResponseEntity<List<FloristicProductDto>> getSeasonalFloristicProducts() {
        return ResponseEntity.ok(floristicProductService.getSeasonalFloristicProducts());
    }

    @GetMapping("/low-stock")
    public ResponseEntity<List<FloristicProductDto>> getLowStockProducts() {
        return ResponseEntity.ok(floristicProductService.getLowStockProducts());
    }

    @GetMapping("/freshness/{days}")
    public ResponseEntity<List<FloristicProductDto>> getProductsWithLimitedFreshness(@PathVariable Integer days) {
        return ResponseEntity.ok(floristicProductService.getProductsWithLimitedFreshness(days));
    }

    @GetMapping("/filter")
    public ResponseEntity<Page<FloristicProductDto>> filterFloristicProducts(
            @RequestParam Long categoryId,
            @RequestParam MeasurementUnit measurementUnit,
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return ResponseEntity.ok(floristicProductService.getFloristicProductsByCategoryAndMeasurementUnit(
                categoryId, measurementUnit, pageable));
    }

    @PostMapping
    public ResponseEntity<FloristicProductDto> createFloristicProduct(@Valid @RequestBody FloristicProductDto floristicProductDto) {
        return new ResponseEntity<>(floristicProductService.createFloristicProduct(floristicProductDto), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<FloristicProductDto> updateFloristicProduct(
            @PathVariable Long id, 
            @Valid @RequestBody FloristicProductDto floristicProductDto) {
        return ResponseEntity.ok(floristicProductService.updateFloristicProduct(id, floristicProductDto));
    }

    @PatchMapping("/{id}/quantity")
    public ResponseEntity<FloristicProductDto> updateFloristicProductQuantity(
            @PathVariable Long id, 
            @RequestParam Integer quantity) {
        return ResponseEntity.ok(floristicProductService.updateFloristicProductQuantity(id, quantity));
    }

    @GetMapping("/{id}/effective-price")
    public ResponseEntity<EffectivePriceDto> getEffectivePrice(@PathVariable Long id) {
        return ResponseEntity.ok(floristicProductService.getEffectivePrice(id));
    }

    @GetMapping("/{id}/fefo-plan")
    public ResponseEntity<FefoAllocationPlanDto> getFefoPlan(
            @PathVariable Long id,
            @RequestParam Integer quantity) {
        return ResponseEntity.ok(floristicProductService.getFefoAllocationPlan(id, quantity));
    }

    @PostMapping("/{id}/fefo-consume")
    public ResponseEntity<FefoAllocationPlanDto> consumeByFefo(
            @PathVariable Long id,
            @Valid @RequestBody FefoConsumeRequestDto request) {
        return ResponseEntity.ok(floristicProductService.consumeByFefo(id, request));
    }

    @PostMapping("/{id}/fefo-reserve")
    public ResponseEntity<FefoAllocationPlanDto> reserveByFefo(
            @PathVariable Long id,
            @Valid @RequestBody FefoConsumeRequestDto request) {
        return ResponseEntity.ok(floristicProductService.reserveByFefo(id, request));
    }

    @PostMapping("/{id}/fefo-release")
    public ResponseEntity<FefoAllocationPlanDto> releaseFefoReservation(
            @PathVariable Long id,
            @Valid @RequestBody FefoConsumeRequestDto request) {
        return ResponseEntity.ok(floristicProductService.releaseFefoReservation(id, request));
    }

    @PostMapping("/{id}/fefo-write-off")
    public ResponseEntity<FefoAllocationPlanDto> writeOffByFefo(
            @PathVariable Long id,
            @Valid @RequestBody FefoConsumeRequestDto request) {
        return ResponseEntity.ok(floristicProductService.writeOffByFefo(id, request));
    }

    @PatchMapping("/{id}/discount")
    public ResponseEntity<FloristicProductDto> setDiscount(
            @PathVariable Long id,
            @RequestParam Integer discountPercent) {
        return ResponseEntity.ok(floristicProductService.setDiscount(id, discountPercent));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFloristicProduct(@PathVariable Long id) {
        floristicProductService.deleteFloristicProduct(id);
        return ResponseEntity.noContent().build();
    }
}
