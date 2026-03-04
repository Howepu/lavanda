package com.omstu.lavanda.order.controller;

import com.omstu.lavanda.order.audit.Auditable;
import com.omstu.lavanda.order.dto.AppSettingDto;
import com.omstu.lavanda.order.service.SettingsService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

/**
 * REST-контроллер для управления настройками приложения.
 *
 * <p>Заменяет localStorage — настройки хранятся в PostgreSQL.</p>
 *
 * <p>Эндпоинты:</p>
 * <ul>
 *   <li>GET  /api/settings           — все настройки (flat map)</li>
 *   <li>GET  /api/settings/grouped   — настройки, сгруппированные по категории</li>
 *   <li>GET  /api/settings/{key}     — одна настройка</li>
 *   <li>PUT  /api/settings/{key}     — обновить одну настройку</li>
 *   <li>PUT  /api/settings/batch     — массовое обновление</li>
 *   <li>GET  /api/settings/category/{category} — по категории</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/settings")
@RequiredArgsConstructor
@Tag(name = "Настройки", description = "Серверное хранение настроек приложения (замена localStorage)")
public class SettingsController {

    private final SettingsService settingsService;

    @GetMapping
    @Operation(summary = "Все настройки", description = "Возвращает Map<key, value>")
    public ResponseEntity<Map<String, String>> getAll() {
        return ResponseEntity.ok(settingsService.getAllFlat());
    }

    @GetMapping("/grouped")
    @Operation(summary = "Настройки по категориям")
    public ResponseEntity<Map<String, List<AppSettingDto>>> getGrouped() {
        return ResponseEntity.ok(settingsService.getAllGrouped());
    }

    @GetMapping("/category/{category}")
    @Operation(summary = "Настройки по категории")
    public ResponseEntity<List<AppSettingDto>> getByCategory(@PathVariable String category) {
        return ResponseEntity.ok(settingsService.getByCategory(category));
    }

    @GetMapping("/{key}")
    @Operation(summary = "Получить настройку по ключу")
    public ResponseEntity<String> getByKey(@PathVariable String key) {
        String value = settingsService.getValue(key);
        if (value == null) return ResponseEntity.notFound().build();
        return ResponseEntity.ok(value);
    }

    @PutMapping("/{key}")
    @Operation(summary = "Обновить настройку")
    @Auditable(action = "UPDATE", entityType = "SETTINGS")
    public ResponseEntity<AppSettingDto> updateSetting(
            @PathVariable String key,
            @RequestBody Map<String, String> body
    ) {
        String value = body.get("value");
        if (value == null) return ResponseEntity.badRequest().build();
        return ResponseEntity.ok(settingsService.updateSetting(key, value));
    }

    @PutMapping("/batch")
    @Operation(summary = "Массовое обновление настроек")
    @Auditable(action = "UPDATE", entityType = "SETTINGS")
    public ResponseEntity<Map<String, String>> updateBatch(@RequestBody Map<String, String> settings) {
        return ResponseEntity.ok(settingsService.updateBatch(settings));
    }
}
