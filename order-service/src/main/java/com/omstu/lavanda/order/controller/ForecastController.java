package com.omstu.lavanda.order.controller;

import com.omstu.lavanda.order.dto.DailySalesDto;
import com.omstu.lavanda.order.dto.ProductSalesDto;
import com.omstu.lavanda.order.repository.ForecastRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.sql.Date;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.stream.Collectors;

/**
 * REST контроллер для предоставления данных продаж для прогнозирования спроса
 */
@Slf4j
@RestController
@RequestMapping("/api/forecast")
@RequiredArgsConstructor
@Tag(name = "Forecast Data", description = "API для получения агрегированных данных продаж для прогнозирования спроса")
public class ForecastController {

    private final ForecastRepository forecastRepository;

    @Operation(summary = "Получить ежедневные продажи",
            description = "Возвращает агрегированные данные продаж по дням за указанный период")
    @GetMapping("/daily-sales")
    public ResponseEntity<List<DailySalesDto>> getDailySales(
            @Parameter(description = "Начальная дата (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "Конечная дата (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        log.info("Запрос ежедневных продаж за период {} - {}", startDate, endDate);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(23, 59, 59);

        List<Object[]> raw = forecastRepository.getDailySalesAggregation(start, end);

        List<DailySalesDto> result = raw.stream()
                .map(row -> DailySalesDto.builder()
                        .date(((Date) row[0]).toLocalDate())
                        .orderCount(((Number) row[1]).longValue())
                        .totalRevenue(row[2] instanceof BigDecimal bd ? bd : BigDecimal.valueOf(((Number) row[2]).doubleValue()))
                        .build())
                .collect(Collectors.toList());

        log.info("Найдено {} дней с продажами", result.size());
        return ResponseEntity.ok(result);
    }

    @Operation(summary = "Получить продажи по товарам",
            description = "Возвращает агрегированные данные продаж по товарам за указанный период")
    @GetMapping("/product-sales")
    public ResponseEntity<List<ProductSalesDto>> getProductSales(
            @Parameter(description = "Начальная дата (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "Конечная дата (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @Parameter(description = "ID товара (опционально)")
            @RequestParam(required = false) Long productId) {

        log.info("Запрос продаж по товарам за период {} - {}", startDate, endDate);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(23, 59, 59);

        List<Object[]> raw = forecastRepository.getDailyProductSalesAggregation(start, end);

        List<ProductSalesDto> result = raw.stream()
                .map(row -> ProductSalesDto.builder()
                        .date(((Date) row[0]).toLocalDate())
                        .productId(((Number) row[1]).longValue())
                        .productName((String) row[2])
                        .productType((String) row[3])
                        .totalQuantity(row[4] instanceof BigDecimal bd ? bd : BigDecimal.valueOf(((Number) row[4]).doubleValue()))
                        .totalRevenue(row[5] instanceof BigDecimal bd ? bd : BigDecimal.valueOf(((Number) row[5]).doubleValue()))
                        .orderCount(((Number) row[6]).longValue())
                        .build())
                .filter(dto -> productId == null || dto.getProductId().equals(productId))
                .collect(Collectors.toList());

        log.info("Найдено {} записей продаж по товарам", result.size());
        return ResponseEntity.ok(result);
    }

    @Operation(summary = "Получить список продаваемых цветов",
            description = "Возвращает список уникальных цветов, проданных за период")
    @GetMapping("/sold-products")
    public ResponseEntity<List<Map<String, Object>>> getSoldProducts(
            @Parameter(description = "Начальная дата (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "Конечная дата (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {

        log.info("Запрос списка проданных товаров за период {} - {}", startDate, endDate);

        LocalDateTime start = startDate.atStartOfDay();
        LocalDateTime end = endDate.atTime(23, 59, 59);

        List<Object[]> raw = forecastRepository.getDistinctSoldProducts(start, end);

        List<Map<String, Object>> result = new ArrayList<>();
        for (Object[] row : raw) {
            Map<String, Object> product = new LinkedHashMap<>();
            product.put("productId", ((Number) row[0]).longValue());
            product.put("productName", row[1]);
            product.put("productType", row[2]);
            result.add(product);
        }

        return ResponseEntity.ok(result);
    }
}
