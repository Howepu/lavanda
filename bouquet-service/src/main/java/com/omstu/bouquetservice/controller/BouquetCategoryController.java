package com.omstu.bouquetservice.controller;

import com.omstu.bouquetservice.dto.BouquetCategoryDto;
import com.omstu.bouquetservice.dto.CreateBouquetCategoryRequest;
import com.omstu.bouquetservice.service.BouquetCategoryService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/bouquet-categories")
@RequiredArgsConstructor
@Tag(name = "Bouquet Categories", description = "Управление категориями букетов")
@CrossOrigin(origins = "*")
public class BouquetCategoryController {

    private final BouquetCategoryService categoryService;

    @GetMapping
    @Operation(summary = "Получить все категории")
    public ResponseEntity<List<BouquetCategoryDto>> getAllCategories() {
        return ResponseEntity.ok(categoryService.getAllCategories());
    }

    @GetMapping("/active")
    @Operation(summary = "Получить активные категории")
    public ResponseEntity<List<BouquetCategoryDto>> getActiveCategories() {
        return ResponseEntity.ok(categoryService.getActiveCategories());
    }

    @GetMapping("/{id}")
    @Operation(summary = "Получить категорию по ID")
    public ResponseEntity<BouquetCategoryDto> getCategoryById(@PathVariable Long id) {
        return ResponseEntity.ok(categoryService.getCategoryById(id));
    }

    @PostMapping
    @Operation(summary = "Создать категорию")
    public ResponseEntity<BouquetCategoryDto> createCategory(@Valid @RequestBody CreateBouquetCategoryRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(categoryService.createCategory(request));
    }

    @PutMapping("/{id}")
    @Operation(summary = "Обновить категорию")
    public ResponseEntity<BouquetCategoryDto> updateCategory(
            @PathVariable Long id,
            @Valid @RequestBody CreateBouquetCategoryRequest request) {
        return ResponseEntity.ok(categoryService.updateCategory(id, request));
    }

    @DeleteMapping("/{id}")
    @Operation(summary = "Удалить категорию")
    public ResponseEntity<Void> deleteCategory(@PathVariable Long id) {
        categoryService.deleteCategory(id);
        return ResponseEntity.noContent().build();
    }

    @PatchMapping("/{id}/toggle-active")
    @Operation(summary = "Переключить активность категории")
    public ResponseEntity<BouquetCategoryDto> toggleActive(@PathVariable Long id) {
        return ResponseEntity.ok(categoryService.toggleActive(id));
    }
}

