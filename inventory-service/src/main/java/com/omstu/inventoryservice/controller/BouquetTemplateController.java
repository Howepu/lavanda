package com.omstu.inventoryservice.controller;

import com.omstu.inventoryservice.dto.BouquetTemplateDto;
import com.omstu.inventoryservice.service.BouquetTemplateService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.context.annotation.Profile;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * @deprecated Контроллер шаблонов букетов перенесён в bouquet-service (порт 8085).
 * Используйте API Gateway: /api/bouquet-templates/**
 * Этот контроллер оставлен для обратной совместимости.
 */
@Deprecated(since = "1.1.0", forRemoval = true)
@RestController
@RequestMapping("/api/bouquet-templates")
@Profile("legacy-bouquet")
@RequiredArgsConstructor
public class BouquetTemplateController {

    private final BouquetTemplateService bouquetTemplateService;

    @GetMapping
    public ResponseEntity<List<BouquetTemplateDto>> getAllBouquetTemplates() {
        return ResponseEntity.ok(bouquetTemplateService.getAllBouquetTemplates());
    }

    @GetMapping("/paged")
    public ResponseEntity<Page<BouquetTemplateDto>> getPagedBouquetTemplates(
            @PageableDefault(size = 20, sort = "name") Pageable pageable) {
        return ResponseEntity.ok(bouquetTemplateService.getAllBouquetTemplates(pageable));
    }

    @GetMapping("/{id}")
    public ResponseEntity<BouquetTemplateDto> getBouquetTemplateById(@PathVariable Long id) {
        return ResponseEntity.ok(bouquetTemplateService.getBouquetTemplateById(id));
    }

    @GetMapping("/search")
    public ResponseEntity<List<BouquetTemplateDto>> searchBouquetTemplatesByName(@RequestParam String name) {
        return ResponseEntity.ok(bouquetTemplateService.searchBouquetTemplatesByName(name));
    }

    @GetMapping("/top-rated")
    public ResponseEntity<List<BouquetTemplateDto>> getTopRatedTemplates(
            @RequestParam(defaultValue = "10") int limit) {
        return ResponseEntity.ok(bouquetTemplateService.getTopRatedTemplates(limit));
    }

    @PostMapping
    public ResponseEntity<BouquetTemplateDto> createBouquetTemplate(@Valid @RequestBody BouquetTemplateDto bouquetTemplateDto) {
        return new ResponseEntity<>(bouquetTemplateService.createBouquetTemplate(bouquetTemplateDto), HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    public ResponseEntity<BouquetTemplateDto> updateBouquetTemplate(
            @PathVariable Long id,
            @Valid @RequestBody BouquetTemplateDto bouquetTemplateDto) {
        return ResponseEntity.ok(bouquetTemplateService.updateBouquetTemplate(id, bouquetTemplateDto));
    }

    @PatchMapping("/{id}/rating")
    public ResponseEntity<BouquetTemplateDto> updateTemplateRating(
            @PathVariable Long id,
            @RequestParam Double rating) {
        return ResponseEntity.ok(bouquetTemplateService.updateTemplateRating(id, rating));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteBouquetTemplate(@PathVariable Long id) {
        bouquetTemplateService.deleteBouquetTemplate(id);
        return ResponseEntity.noContent().build();
    }
}
