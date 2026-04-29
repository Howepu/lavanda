package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.BouquetDto;
import com.omstu.inventoryservice.service.BouquetService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

/**
 * @deprecated Контроллер букетов перенесён в bouquet-service (порт 8085).
 * Используйте API Gateway: /api/bouquets/**
 * Этот контроллер оставлен для обратной совместимости.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@RestController
@RequestMapping("/api/bouquets")
@Profile("legacy-bouquet")
@RequiredArgsConstructor
public class BouquetController {

    private final BouquetService bouquetService;

    @GetMapping
    public ResponseEntity<List<BouquetDto>> getAllBouquets() {
        return ResponseEntity.ok(bouquetService.getAllBouquets());
    }

    @GetMapping("/paged")
    public ResponseEntity<Page<BouquetDto>> getPagedBouquets(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(bouquetService.getAllBouquets(pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BouquetDto> getBouquetById(@PathVariable Long id) {
        return ResponseEntity.ok(bouquetService.getBouquetById(id));
    }

    @GetMapping("/template/{templateId}")
    public ResponseEntity<List<BouquetDto>> getBouquetsByTemplate(@PathVariable Long templateId) {
        return ResponseEntity.ok(bouquetService.getBouquetsByTemplate(templateId));
    }

    @GetMapping("/template/{templateId}/paged")
    public ResponseEntity<Page<BouquetDto>> getPagedBouquetsByTemplate(
            @PathVariable Long templateId,
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(bouquetService.getBouquetsByTemplate(templateId, pageable));
    }

    @GetMapping("/custom")
    public ResponseEntity<List<BouquetDto>> getCustomBouquets() {
        return ResponseEntity.ok(bouquetService.getCustomBouquets());
    }

    @GetMapping("/custom/paged")
    public ResponseEntity<Page<BouquetDto>> getPagedCustomBouquets(
            @PageableDefault(size = 20, sort = "createdAt") Pageable pageable) {
        return ResponseEntity.ok(bouquetService.getCustomBouquets(pageable));
    }

    @GetMapping("/date-range")
    public ResponseEntity<List<BouquetDto>> getBouquetsByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime start,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime end) {
        return ResponseEntity.ok(bouquetService.getBouquetsByDateRange(start, end));
    }

    @GetMapping("/price-range")
    public ResponseEntity<Page<BouquetDto>> getBouquetsByPriceRange(
            @RequestParam(defaultValue = "0") BigDecimal minPrice,
            @RequestParam(defaultValue = "99999999") BigDecimal maxPrice,
            @PageableDefault(size = 20, sort = "totalPrice") Pageable pageable) {
        return ResponseEntity.ok(bouquetService.getBouquetsByPriceRange(minPrice, maxPrice, pageable));
    }

    @PostMapping
    public ResponseEntity<BouquetDto> createBouquet(@Valid @RequestBody BouquetDto bouquetDto) {
        return new ResponseEntity<>(bouquetService.createBouquet(bouquetDto), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BouquetDto> updateBouquet(
            @PathVariable Long id,
            @Valid @RequestBody BouquetDto bouquetDto) {
        return ResponseEntity.ok(bouquetService.updateBouquet(id, bouquetDto));
    }

    @PatchMapping("/{id}/price")
    public ResponseEntity<BouquetDto> updateBouquetPrice(
            @PathVariable Long id,
            @RequestParam BigDecimal totalPrice) {
        return ResponseEntity.ok(bouquetService.updateBouquetPrice(id, totalPrice));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBouquet(@PathVariable Long id) {
        bouquetService.deleteBouquet(id);
        return ResponseEntity.noContent().build();
    }
}
