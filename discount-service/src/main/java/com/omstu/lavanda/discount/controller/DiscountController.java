package com.omstu.lavanda.discount.controller;

import com.omstu.lavanda.discount.dto.*;
import com.omstu.lavanda.discount.mapper.DiscountMapper;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountTriggerType;
import com.omstu.lavanda.discount.service.DiscountService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.responses.ApiResponse;
import io.swagger.v3.oas.annotations.responses.ApiResponses;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

/**
 * REST контроллер для управления скидками/промокодами в LAVANDA ERP
 */
@Slf4j
@RestController
@RequestMapping("/api/discounts")
@RequiredArgsConstructor
@Tag(name = "Discount Management", description = "API для управления скидками и промокодами в цветочной мастерской LAVANDA")
public class DiscountController {

    private final DiscountService discountService;
    private final DiscountMapper discountMapper;

    @Operation(summary = "Создать новую скидку", description = "Создает новую скидку/промокод в системе")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "201", description = "Скидка успешно создана"),
            @ApiResponse(responseCode = "400", description = "Некорректные данные скидки"),
            @ApiResponse(responseCode = "409", description = "Промокод уже существует"),
            @ApiResponse(responseCode = "500", description = "Внутренняя ошибка сервера")
    })
    @PostMapping
    public ResponseEntity<DiscountDto> createDiscount(@Valid @RequestBody CreateDiscountRequest request) {
        log.info("Создание новой скидки: {} с промокодом: {}", request.getName(), request.getPromoCode());
        
        Discount discount = discountMapper.toEntity(request);
        Discount createdDiscount = discountService.createDiscount(discount);
        DiscountDto discountDto = discountMapper.toDto(createdDiscount);
        
        log.info("Скидка создана с ID: {}", createdDiscount.getId());
        return ResponseEntity.status(HttpStatus.CREATED).body(discountDto);
    }

    @Operation(summary = "Получить скидку по ID", description = "Возвращает скидку по её идентификатору")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Скидка найдена"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена")
    })
    @GetMapping("/{id}")
    public ResponseEntity<DiscountDto> getDiscountById(
            @Parameter(description = "ID скидки") @PathVariable Long id) {
        log.debug("Получение скидки по ID: {}", id);
        
        return discountService.getDiscountById(id)
                .map(discountMapper::toDto)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Получить скидку по промокоду", description = "Возвращает скидку по её промокоду")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Скидка найдена"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена")
    })
    @GetMapping("/promo/{promoCode}")
    public ResponseEntity<DiscountDto> getDiscountByPromoCode(
            @Parameter(description = "Промокод") @PathVariable String promoCode) {
        log.debug("Получение скидки по промокоду: {}", promoCode);
        
        return discountService.getDiscountByPromoCode(promoCode)
                .map(discountMapper::toDto)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Получить все скидки", description = "Возвращает список всех скидок с пагинацией")
    @GetMapping
    public ResponseEntity<Page<DiscountDto>> getAllDiscounts(
            @Parameter(description = "Номер страницы (начиная с 0)") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Размер страницы") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Поле для сортировки") @RequestParam(defaultValue = "createdAt") String sortBy,
            @Parameter(description = "Направление сортировки") @RequestParam(defaultValue = "desc") String sortDir) {
        
        log.debug("Получение всех скидок: page={}, size={}, sortBy={}, sortDir={}", page, size, sortBy, sortDir);
        
        Sort sort = sortDir.equalsIgnoreCase("desc") ? 
                Sort.by(sortBy).descending() : Sort.by(sortBy).ascending();
        Pageable pageable = PageRequest.of(page, size, sort);
        
        Page<Discount> discounts = discountService.getAllDiscounts(pageable);
        Page<DiscountDto> discountDtos = discounts.map(discountMapper::toDto);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Получить активные скидки", description = "Возвращает список активных скидок с пагинацией")
    @GetMapping("/active")
    public ResponseEntity<Page<DiscountDto>> getActiveDiscounts(
            @Parameter(description = "Номер страницы") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Размер страницы") @RequestParam(defaultValue = "20") int size) {
        
        log.debug("Получение активных скидок");
        Pageable pageable = PageRequest.of(page, size, Sort.by("createdAt").descending());
        
        Page<Discount> discounts = discountService.getActiveDiscounts(pageable);
        Page<DiscountDto> discountDtos = discounts.map(discountMapper::toDto);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Получить запланированные скидки", description = "Возвращает список запланированных скидок")
    @GetMapping("/scheduled")
    public ResponseEntity<Page<DiscountDto>> getScheduledDiscounts(
            @Parameter(description = "Номер страницы") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Размер страницы") @RequestParam(defaultValue = "20") int size) {
        
        log.debug("Получение запланированных скидок");
        Pageable pageable = PageRequest.of(page, size, Sort.by("startDate").ascending());
        
        Page<Discount> discounts = discountService.getScheduledDiscounts(pageable);
        Page<DiscountDto> discountDtos = discounts.map(discountMapper::toDto);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Получить завершённые скидки", description = "Возвращает список завершённых скидок")
    @GetMapping("/expired")
    public ResponseEntity<Page<DiscountDto>> getExpiredDiscounts(
            @Parameter(description = "Номер страницы") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Размер страницы") @RequestParam(defaultValue = "20") int size) {
        
        log.debug("Получение завершённых скидок");
        Pageable pageable = PageRequest.of(page, size, Sort.by("endDate").descending());
        
        Page<Discount> discounts = discountService.getExpiredDiscounts(pageable);
        Page<DiscountDto> discountDtos = discounts.map(discountMapper::toDto);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Получить скидки по статусу", description = "Возвращает список скидок с определённым статусом")
    @GetMapping("/status/{status}")
    public ResponseEntity<List<DiscountDto>> getDiscountsByStatus(
            @Parameter(description = "Статус скидки") @PathVariable DiscountStatus status) {
        log.debug("Получение скидок по статусу: {}", status);
        
        List<Discount> discounts = discountService.getDiscountsByStatus(status);
        List<DiscountDto> discountDtos = discountMapper.toDtoList(discounts);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Обновить скидку", description = "Обновляет существующую скидку")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Скидка успешно обновлена"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена"),
            @ApiResponse(responseCode = "400", description = "Некорректные данные скидки")
    })
    @PutMapping("/{id}")
    public ResponseEntity<DiscountDto> updateDiscount(
            @Parameter(description = "ID скидки") @PathVariable Long id,
            @Valid @RequestBody UpdateDiscountRequest request) {
        log.info("Обновление скидки с ID: {}", id);
        
        return discountService.getDiscountById(id)
                .map(existingDiscount -> {
                    discountMapper.updateEntity(existingDiscount, request);
                    Discount updatedDiscount = discountService.updateDiscount(existingDiscount);
                    return ResponseEntity.ok(discountMapper.toDto(updatedDiscount));
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @Operation(summary = "Активировать скидку", description = "Активирует скидку")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Скидка активирована"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена")
    })
    @PatchMapping("/{id}/activate")
    public ResponseEntity<DiscountDto> activateDiscount(
            @Parameter(description = "ID скидки") @PathVariable Long id) {
        log.info("Активация скидки с ID: {}", id);
        
        Discount discount = discountService.activateDiscount(id);
        return ResponseEntity.ok(discountMapper.toDto(discount));
    }

    @Operation(summary = "Приостановить скидку", description = "Приостанавливает скидку")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Скидка приостановлена"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена")
    })
    @PatchMapping("/{id}/pause")
    public ResponseEntity<DiscountDto> pauseDiscount(
            @Parameter(description = "ID скидки") @PathVariable Long id) {
        log.info("Приостановка скидки с ID: {}", id);
        
        Discount discount = discountService.pauseDiscount(id);
        return ResponseEntity.ok(discountMapper.toDto(discount));
    }

    @Operation(summary = "Изменить статус скидки", description = "Изменяет статус существующей скидки")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Статус скидки изменён"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена")
    })
    @PatchMapping("/{id}/status")
    public ResponseEntity<DiscountDto> updateDiscountStatus(
            @Parameter(description = "ID скидки") @PathVariable Long id,
            @Parameter(description = "Новый статус") @RequestParam DiscountStatus status) {
        log.info("Изменение статуса скидки ID: {} на {}", id, status);
        
        Discount discount = discountService.updateDiscountStatus(id, status);
        return ResponseEntity.ok(discountMapper.toDto(discount));
    }

    @Operation(summary = "Удалить скидку", description = "Удаляет скидку из системы")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "204", description = "Скидка успешно удалена"),
            @ApiResponse(responseCode = "404", description = "Скидка не найдена")
    })
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteDiscount(
            @Parameter(description = "ID скидки") @PathVariable Long id) {
        log.info("Удаление скидки с ID: {}", id);
        
        discountService.deleteDiscount(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Применить промокод", description = "Применяет промокод к сумме заказа и возвращает результат")
    @ApiResponses(value = {
            @ApiResponse(responseCode = "200", description = "Результат применения промокода")
    })
    @PostMapping("/apply")
    public ResponseEntity<ApplyPromoCodeResponse> applyPromoCode(
            @Valid @RequestBody ApplyPromoCodeRequest request) {
        log.info("Применение промокода: {} к сумме: {}", request.getPromoCode(), request.getOrderAmount());
        
        ApplyPromoCodeResponse response = discountService.applyPromoCode(request);
        return ResponseEntity.ok(response);
    }

    @Operation(summary = "Проверить промокод", description = "Проверяет валидность промокода")
    @GetMapping("/validate/{promoCode}")
    public ResponseEntity<Boolean> validatePromoCode(
            @Parameter(description = "Промокод") @PathVariable String promoCode) {
        log.debug("Проверка промокода: {}", promoCode);
        
        boolean isValid = discountService.isPromoCodeValid(promoCode);
        return ResponseEntity.ok(isValid);
    }

    @Operation(summary = "Проверить существование промокода", description = "Проверяет, существует ли промокод в системе")
    @GetMapping("/exists/{promoCode}")
    public ResponseEntity<Boolean> promoCodeExists(
            @Parameter(description = "Промокод") @PathVariable String promoCode) {
        log.debug("Проверка существования промокода: {}", promoCode);
        
        boolean exists = discountService.promoCodeExists(promoCode);
        return ResponseEntity.ok(exists);
    }

    @Operation(summary = "Поиск скидок", description = "Поиск скидок по названию или промокоду")
    @GetMapping("/search")
    public ResponseEntity<Page<DiscountDto>> searchDiscounts(
            @Parameter(description = "Поисковый запрос") @RequestParam String query,
            @Parameter(description = "Номер страницы") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Размер страницы") @RequestParam(defaultValue = "20") int size) {
        
        log.debug("Поиск скидок по запросу: {}", query);
        Pageable pageable = PageRequest.of(page, size);
        
        Page<Discount> discounts = discountService.searchDiscounts(query, pageable);
        Page<DiscountDto> discountDtos = discounts.map(discountMapper::toDto);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Получить статистику скидок", description = "Возвращает общую статистику по скидкам")
    @GetMapping("/statistics")
    public ResponseEntity<DiscountStatisticsDto> getDiscountStatistics() {
        log.debug("Получение статистики по скидкам");
        
        DiscountStatisticsDto statistics = discountService.getDiscountStatistics();
        return ResponseEntity.ok(statistics);
    }

    @Operation(summary = "Получить скидки по категории", description = "Возвращает скидки для определённой категории товаров")
    @GetMapping("/category/{categoryId}")
    public ResponseEntity<List<DiscountDto>> getDiscountsByCategory(
            @Parameter(description = "ID категории") @PathVariable Long categoryId) {
        log.debug("Получение скидок по категории: {}", categoryId);
        
        List<Discount> discounts = discountService.getDiscountsByCategory(categoryId);
        List<DiscountDto> discountDtos = discountMapper.toDtoList(discounts);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Получить истекающие скидки", description = "Возвращает скидки, которые истекут в течение указанного количества дней")
    @GetMapping("/expiring")
    public ResponseEntity<List<DiscountDto>> getExpiringDiscounts(
            @Parameter(description = "Количество дней") @RequestParam(defaultValue = "7") int days) {
        log.debug("Получение скидок, истекающих в течение {} дней", days);
        
        List<Discount> discounts = discountService.getExpiringDiscounts(days);
        List<DiscountDto> discountDtos = discountMapper.toDtoList(discounts);
        
        return ResponseEntity.ok(discountDtos);
    }

    @Operation(summary = "Увеличить счётчик использования", description = "Увеличивает счётчик использований промокода (вызывается при оформлении заказа)")
    @PostMapping("/promo/{promoCode}/use")
    public ResponseEntity<Void> incrementUsageCount(
            @Parameter(description = "Промокод") @PathVariable String promoCode) {
        log.info("Увеличение счётчика использований промокода: {}", promoCode);
        
        discountService.incrementUsageCount(promoCode);
        return ResponseEntity.ok().build();
    }

    @Operation(
        summary = "Получить скидки по типу триггера",
        description = "Возвращает активные скидки для заданного типа события: " +
                      "MANUAL, FIRST_ORDER, BIRTHDAY, CUMULATIVE_AMOUNT, HOLIDAY_AUTO")
    @GetMapping("/trigger/{triggerType}")
    public ResponseEntity<List<DiscountDto>> getDiscountsByTriggerType(
            @Parameter(description = "Тип триггера") @PathVariable DiscountTriggerType triggerType) {
        log.debug("Получение скидок по триггеру: {}", triggerType);

        List<Discount> discounts = discountService.getDiscountsByTriggerType(triggerType);
        List<DiscountDto> discountDtos = discountMapper.toDtoList(discounts);

        return ResponseEntity.ok(discountDtos);
    }
}
