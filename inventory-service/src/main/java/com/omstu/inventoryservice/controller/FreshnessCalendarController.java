package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.BatchTrainingDataDto;
import com.omstu.inventoryservice.dto.DiscountPredictionResponse;
import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.dto.FreshnessStatsDto;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.service.FreshnessCalendarService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/freshness")
@RequiredArgsConstructor
public class FreshnessCalendarController {

    private final FreshnessCalendarService freshnessService;

    @GetMapping
    public ResponseEntity<List<FreshnessCalendarDto>> getAllFreshness() {
        return ResponseEntity.ok(freshnessService.getAllFreshness());
    }

    @GetMapping("/{id}")
    public ResponseEntity<FreshnessCalendarDto> getById(@PathVariable Long id) {
        return freshnessService.getById(id)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/by-flower/{flowerId}")
    public ResponseEntity<List<FreshnessCalendarDto>> getByFlower(@PathVariable Long flowerId) {
        return ResponseEntity.ok(freshnessService.getByFlowerId(flowerId));
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<FreshnessCalendarDto>> getByStatus(@PathVariable FreshnessStatus status) {
        return ResponseEntity.ok(freshnessService.getByStatus(status));
    }

    @GetMapping("/expiring-soon")
    public ResponseEntity<List<FreshnessCalendarDto>> getExpiringSoon(
        @RequestParam(defaultValue = "3") int days
    ) {
        return ResponseEntity.ok(freshnessService.getExpiringSoon(days));
    }

    @GetMapping("/critical")
    public ResponseEntity<List<FreshnessCalendarDto>> getCriticalAndExpired() {
        return ResponseEntity.ok(freshnessService.getCriticalAndExpired());
    }

    @GetMapping("/stats")
    public ResponseEntity<FreshnessStatsDto> getStatistics() {
        return ResponseEntity.ok(freshnessService.getStatistics());
    }

    @PostMapping
    public ResponseEntity<FreshnessCalendarDto> create(@Valid @RequestBody FreshnessCalendarDto dto) {
        FreshnessCalendarDto created = freshnessService.create(dto);
        return ResponseEntity.status(HttpStatus.CREATED).body(created);
    }

    @PutMapping("/{id}")
    public ResponseEntity<FreshnessCalendarDto> update(
        @PathVariable Long id,
        @Valid @RequestBody FreshnessCalendarDto dto
    ) {
        FreshnessCalendarDto updated = freshnessService.update(id, dto);
        return ResponseEntity.ok(updated);
    }

    @PatchMapping("/{id}/discount")
    public ResponseEntity<Void> applyDiscount(
        @PathVariable Long id,
        @RequestParam Integer percentage
    ) {
        freshnessService.applyDiscount(id, percentage);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{id}/recommended-discount")
    public ResponseEntity<Void> applyRecommendedDiscount(@PathVariable Long id) {
        freshnessService.applyRecommendedDiscount(id);
        return ResponseEntity.ok().build();
    }

    @PatchMapping("/{id}/ml-discount")
    public ResponseEntity<?> applyMlRecommendedDiscount(@PathVariable Long id) {
        DiscountPredictionResponse mlResponse = freshnessService.applyMlRecommendedDiscount(id);
        if (mlResponse != null) {
            return ResponseEntity.ok(mlResponse);
        }
        return ResponseEntity.ok(Map.of(
            "source", "rule-based-fallback",
            "message", "ML-сервис недоступен, применены правила"
        ));
    }

    @PatchMapping("/{id}/sell")
    public ResponseEntity<Void> markAsSold(@PathVariable Long id) {
        freshnessService.markAsSold(id);
        return ResponseEntity.ok().build();
    }

    @PostMapping("/{id}/write-off")
    public ResponseEntity<Void> writeOff(
        @PathVariable Long id,
        @RequestBody Map<String, String> payload
    ) {
        String reason = payload.getOrDefault("reason", "Истек срок годности");
        freshnessService.writeOff(id, reason);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        freshnessService.delete(id);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/update-statuses")
    public ResponseEntity<Map<String, Integer>> updateAllStatuses() {
        int updated = freshnessService.updateAllFreshnessStatuses();
        return ResponseEntity.ok(Map.of("updated", updated));
    }

    /**
     * Экспорт обучающих данных для ML-модели.
     * Возвращает завершённые партии (проданные / списанные / просроченные)
     * с исходами для обучения модели на реальных данных.
     */
    @GetMapping("/training-data")
    public ResponseEntity<List<BatchTrainingDataDto>> getTrainingData() {
        return ResponseEntity.ok(freshnessService.getTrainingData());
    }
}
