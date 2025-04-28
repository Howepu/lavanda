package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.BatchTrainingDataDto;
import com.omstu.inventoryservice.dto.DiscountPredictionResponse;
import com.omstu.inventoryservice.dto.FreshnessCalendarDto;
import com.omstu.inventoryservice.dto.FreshnessBatchOperationRequestDto;
import com.omstu.inventoryservice.dto.FreshnessStatsDto;
import com.omstu.inventoryservice.dto.FreshnessTraceDto;
import com.omstu.inventoryservice.model.BatchLifecycleStatus;
import com.omstu.inventoryservice.model.FreshnessStatus;
import com.omstu.inventoryservice.service.FreshnessCalendarService;
import com.omstu.inventoryservice.service.QrCodeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/freshness")
@RequiredArgsConstructor
public class FreshnessCalendarController {

    private final FreshnessCalendarService freshnessService;
    private final QrCodeService qrCodeService;

    @Value("${lavanda.frontend-url:http://localhost:3000}")
    private String frontendUrl;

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

    @GetMapping("/{id}/trace")
    public ResponseEntity<FreshnessTraceDto> getTrace(@PathVariable Long id) {
        return ResponseEntity.ok(freshnessService.getTrace(id));
    }

    @GetMapping("/by-flower/{flowerId}")
    public ResponseEntity<List<FreshnessCalendarDto>> getByFlower(@PathVariable Long flowerId) {
        return ResponseEntity.ok(freshnessService.getByFlowerId(flowerId));
    }

    /**
     * Получить данные партии по её номеру (FC-CUR-20260405-042 и т.п.).
     * Используется при сканировании QR / ввода номера вручную.
     */
    @GetMapping("/by-batch/{batchNumber}")
    public ResponseEntity<FreshnessCalendarDto> getByBatchNumber(@PathVariable String batchNumber) {
        return freshnessService.getByBatchNumber(batchNumber)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    /**
     * PNG QR-кода, ведущего на страницу партии в ERP.
     * Содержимое: {@code <frontend-url>/inventory/batch/<batchNumber>}.
     */
    @GetMapping(value = "/by-batch/{batchNumber}/qr", produces = MediaType.IMAGE_PNG_VALUE)
    public ResponseEntity<byte[]> getBatchQr(
            @PathVariable String batchNumber,
            @RequestParam(defaultValue = "512") int size
    ) {
        // Валидация: партия должна существовать, иначе не надо генерировать «мусорный» QR
        if (freshnessService.getByBatchNumber(batchNumber).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        String url = frontendUrl.replaceAll("/+$", "") + "/inventory/batch/" + batchNumber;
        byte[] png = qrCodeService.generatePng(url, size);
        return ResponseEntity.ok()
                .contentType(MediaType.IMAGE_PNG)
                .cacheControl(CacheControl.maxAge(Duration.ofHours(1)).cachePublic())
                .body(png);
    }

    @GetMapping("/status/{status}")
    public ResponseEntity<List<FreshnessCalendarDto>> getByStatus(@PathVariable FreshnessStatus status) {
        return ResponseEntity.ok(freshnessService.getByStatus(status));
    }

    @GetMapping("/lifecycle/{status}")
    public ResponseEntity<List<FreshnessCalendarDto>> getByLifecycleStatus(@PathVariable BatchLifecycleStatus status) {
        return ResponseEntity.ok(freshnessService.getByLifecycleStatus(status));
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

    @PostMapping("/{id}/consume")
    public ResponseEntity<FreshnessCalendarDto> consume(
        @PathVariable Long id,
        @Valid @RequestBody FreshnessBatchOperationRequestDto payload
    ) {
        return ResponseEntity.ok(freshnessService.consume(id, payload));
    }

    @PostMapping("/{id}/write-off")
    public ResponseEntity<FreshnessCalendarDto> writeOff(
        @PathVariable Long id,
        @RequestBody FreshnessBatchOperationRequestDto payload
    ) {
        return ResponseEntity.ok(freshnessService.writeOff(id, payload));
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

    /**
     * Импорт исторических записей из боевой выгрузки.
     * Ожидает список JSON-объектов в формате FreshnessCalendarDto.
     */
    @PostMapping(value = "/import-real-data", consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<Map<String, Object>> importRealData(
            @RequestBody List<@Valid FreshnessCalendarDto> records
    ) {
        return ResponseEntity.ok(freshnessService.importHistoricalEntries(records));
    }
}
