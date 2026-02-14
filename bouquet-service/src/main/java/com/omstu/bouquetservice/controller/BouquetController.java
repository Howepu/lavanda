package com.omstu.bouquetservice.controller;

import com.omstu.bouquetservice.dto.BouquetDto;
import com.omstu.bouquetservice.model.BouquetStatus;
import com.omstu.bouquetservice.service.BouquetService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/bouquets")
@RequiredArgsConstructor
@Tag(name = "Bouquets", description = "Управление собранными букетами")
@CrossOrigin(origins = "*")
public class BouquetController {

    private final BouquetService bouquetService;

    @GetMapping
    @Operation(summary = "Получить все букеты")
    public ResponseEntity<Page<BouquetDto>> getAllBouquets(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(bouquetService.getAllBouquets(page, size));
    }

    @GetMapping("/status/{status}")
    @Operation(summary = "Получить букеты по статусу")
    public ResponseEntity<Page<BouquetDto>> getBouquetsByStatus(
            @PathVariable BouquetStatus status,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(bouquetService.getBouquetsByStatus(status, page, size));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Получить букет по ID")
    public ResponseEntity<BouquetDto> getBouquetById(@PathVariable Long id) {
        return ResponseEntity.ok(bouquetService.getBouquetById(id));
    }

    @GetMapping("/order/{orderId}")
    @Operation(summary = "Получить букеты по заказу")
    public ResponseEntity<List<BouquetDto>> getBouquetsByOrderId(@PathVariable Long orderId) {
        return ResponseEntity.ok(bouquetService.getBouquetsByOrderId(orderId));
    }

    @GetMapping("/florist/{floristId}")
    @Operation(summary = "Получить букеты флориста")
    public ResponseEntity<List<BouquetDto>> getBouquetsByFloristId(@PathVariable Long floristId) {
        return ResponseEntity.ok(bouquetService.getBouquetsByFloristId(floristId));
    }

    @PostMapping("/from-template")
    @Operation(summary = "Создать букет из шаблона")
    public ResponseEntity<BouquetDto> createFromTemplate(
            @RequestParam Long templateId,
            @RequestParam(required = false) Long orderId,
            @RequestParam(required = false) Long floristId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bouquetService.createFromTemplate(templateId, orderId, floristId));
    }

    @PostMapping("/custom")
    @Operation(summary = "Создать кастомный букет")
    public ResponseEntity<BouquetDto> createCustomBouquet(
            @RequestParam String name,
            @RequestParam(required = false) String description,
            @RequestParam(required = false) Long orderId,
            @RequestParam(required = false) Long floristId) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(bouquetService.createCustomBouquet(name, description, orderId, floristId));
    }

    @PatchMapping("/{id}/status")
    @Operation(summary = "Обновить статус букета")
    public ResponseEntity<BouquetDto> updateStatus(
            @PathVariable Long id,
            @RequestParam BouquetStatus status) {
        return ResponseEntity.ok(bouquetService.updateStatus(id, status));
    }

    @PatchMapping("/{id}/assign-florist")
    @Operation(summary = "Назначить флориста")
    public ResponseEntity<BouquetDto> assignFlorist(
            @PathVariable Long id,
            @RequestParam Long floristId) {
        return ResponseEntity.ok(bouquetService.assignFlorist(id, floristId));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Удалить букет")
    public ResponseEntity<Void> deleteBouquet(@PathVariable Long id) {
        bouquetService.deleteBouquet(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/statistics")
    @Operation(summary = "Получить статистику по букетам")
    public ResponseEntity<Map<String, Object>> getStatistics() {
        Map<String, Object> stats = Map.of(
                "pending", bouquetService.countByStatus(BouquetStatus.PENDING),
                "inProgress", bouquetService.countByStatus(BouquetStatus.IN_PROGRESS),
                "assembled", bouquetService.countByStatus(BouquetStatus.ASSEMBLED),
                "ready", bouquetService.countByStatus(BouquetStatus.READY)
        );
        return ResponseEntity.ok(stats);
    }
}

