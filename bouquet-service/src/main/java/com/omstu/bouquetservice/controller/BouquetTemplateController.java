package com.omstu.bouquetservice.controller;

import com.omstu.bouquetservice.dto.BouquetTemplateDto;
import com.omstu.bouquetservice.dto.BouquetFefoPreviewDto;
import com.omstu.bouquetservice.dto.CreateBouquetTemplateRequest;
import com.omstu.bouquetservice.dto.RecalculatedPriceDto;
import com.omstu.bouquetservice.service.BouquetTemplateService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api/bouquet-templates")
@RequiredArgsConstructor
@Tag(name = "Bouquet Templates", description = "Управление шаблонами букетов (товары)")
@CrossOrigin(origins = "*")
public class BouquetTemplateController {

    private final BouquetTemplateService templateService;

    @GetMapping
    @Operation(summary = "Получить все шаблоны букетов")
    public ResponseEntity<Page<BouquetTemplateDto>> getAllTemplates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(defaultValue = "name") String sortBy,
            @RequestParam(defaultValue = "asc") String sortDir) {
        return ResponseEntity.ok(templateService.getAllTemplates(page, size, sortBy, sortDir));
    }

    @GetMapping("/active")
    @Operation(summary = "Получить активные шаблоны")
    public ResponseEntity<Page<BouquetTemplateDto>> getActiveTemplates(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(templateService.getActiveTemplates(page, size));
    }

    @GetMapping("/category/{categoryId}")
    @Operation(summary = "Получить шаблоны по категории")
    public ResponseEntity<Page<BouquetTemplateDto>> getTemplatesByCategory(
            @PathVariable Long categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(templateService.getTemplatesByCategory(categoryId, page, size));
    }

    @GetMapping("/{id}")
    @Operation(summary = "Получить шаблон по ID")
    public ResponseEntity<BouquetTemplateDto> getTemplateById(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.getTemplateById(id));
    }

    @GetMapping("/article/{articleNumber}")
    @Operation(summary = "Получить шаблон по артикулу")
    public ResponseEntity<BouquetTemplateDto> getTemplateByArticle(@PathVariable String articleNumber) {
        return ResponseEntity.ok(templateService.getTemplateByArticle(articleNumber));
    }

    @GetMapping("/{id}/fefo-preview")
    @Operation(summary = "Получить FEFO-превью шаблона букета")
    public ResponseEntity<BouquetFefoPreviewDto> getFefoPreview(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.getFefoPreview(id));
    }

    @GetMapping("/top-selling")
    @Operation(summary = "Получить топ продаваемых букетов")
    public ResponseEntity<List<BouquetTemplateDto>> getTopSelling(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(templateService.getTopSelling(limit));
    }

    @GetMapping("/top-rated")
    @Operation(summary = "Получить топ букетов по рейтингу")
    public ResponseEntity<List<BouquetTemplateDto>> getTopRated(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(templateService.getTopRated(limit));
    }

    @GetMapping("/search")
    @Operation(summary = "Поиск шаблонов")
    public ResponseEntity<Page<BouquetTemplateDto>> searchTemplates(
            @RequestParam String query,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(templateService.searchTemplates(query, page, size));
    }

    @GetMapping("/price-range")
    @Operation(summary = "Получить шаблоны в ценовом диапазоне")
    public ResponseEntity<Page<BouquetTemplateDto>> getByPriceRange(
            @RequestParam BigDecimal minPrice,
            @RequestParam BigDecimal maxPrice,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        return ResponseEntity.ok(templateService.getByPriceRange(minPrice, maxPrice, page, size));
    }

    @PostMapping
    @Operation(summary = "Создать шаблон букета")
    public ResponseEntity<BouquetTemplateDto> createTemplate(@Valid @RequestBody CreateBouquetTemplateRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(templateService.createTemplate(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Обновить шаблон букета")
    public ResponseEntity<BouquetTemplateDto> updateTemplate(
            @PathVariable Long id,
            @Valid @RequestBody CreateBouquetTemplateRequest request) {
        return ResponseEntity.ok(templateService.updateTemplate(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Удалить шаблон букета")
    public ResponseEntity<Void> deleteTemplate(@PathVariable Long id) {
        templateService.deleteTemplate(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/toggle-active")
    @Operation(summary = "Переключить активность шаблона")
    public ResponseEntity<BouquetTemplateDto> toggleActive(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.toggleActive(id));
    }

    @PatchMapping("/{id}/increment-sales")
    @Operation(summary = "Увеличить счетчик продаж")
    public ResponseEntity<BouquetTemplateDto> incrementSales(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.incrementSalesCount(id));
    }

    @PatchMapping("/{id}/rating")
    @Operation(summary = "Обновить рейтинг")
    public ResponseEntity<BouquetTemplateDto> updateRating(
            @PathVariable Long id,
            @RequestParam Double rating) {
        return ResponseEntity.ok(templateService.updateRating(id, rating));
    }

    @PostMapping("/{id}/recalculate-cost")
    @Operation(summary = "Пересчитать себестоимость букета с учётом скидок на цветы за свежесть")
    public ResponseEntity<RecalculatedPriceDto> recalculateCost(@PathVariable Long id) {
        return ResponseEntity.ok(templateService.recalculateCostWithFreshness(id));
    }

    @PostMapping("/recalculate-by-material/{materialId}")
    @Operation(summary = "Пересчитать все букеты, содержащие указанный материал")
    public ResponseEntity<List<RecalculatedPriceDto>> recalculateByMaterial(@PathVariable Long materialId) {
        return ResponseEntity.ok(templateService.recalculateByMaterial(materialId));
    }
}

