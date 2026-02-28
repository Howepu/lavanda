package com.omstu.lavanda.order.controller;

import com.omstu.lavanda.order.service.ReportService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Контроллер для генерации и скачивания отчётов (PDF, Excel)
 */
@RestController
@RequestMapping("/api/reports")
@RequiredArgsConstructor
@Slf4j
@Tag(name = "Отчёты", description = "Генерация PDF/Excel отчётов")
@CrossOrigin(origins = {"http://localhost:3000", "http://localhost:3001"})
public class ReportController {

    private final ReportService reportService;

    /**
     * Финансовый отчёт за период → PDF
     */
    @GetMapping("/financial/pdf")
    @Operation(summary = "Скачать финансовый отчёт (PDF)",
            description = "Генерирует PDF-отчёт с выручкой, прибылью, топ-букетами за указанный период")
    public ResponseEntity<byte[]> downloadFinancialReportPdf(
            @Parameter(description = "Дата начала (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "Дата окончания (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        try {
            LocalDateTime start = startDate.atStartOfDay();
            LocalDateTime end = endDate.atTime(23, 59, 59);

            byte[] pdf = reportService.generateFinancialReportPdf(start, end);

            String filename = "financial_report_" + startDate + "_" + endDate + ".pdf";

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
                    .contentType(MediaType.APPLICATION_PDF)
                    .contentLength(pdf.length)
                    .body(pdf);
        } catch (Exception e) {
            log.error("Ошибка генерации PDF отчёта: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }

    /**
     * Список заказов за период → Excel
     */
    @GetMapping("/orders/excel")
    @Operation(summary = "Скачать список заказов (Excel)",
            description = "Генерирует Excel-файл со всеми заказами, позициями и сводкой за указанный период")
    public ResponseEntity<byte[]> downloadOrdersExcel(
            @Parameter(description = "Дата начала (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @Parameter(description = "Дата окончания (yyyy-MM-dd)")
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate
    ) {
        try {
            LocalDateTime start = startDate.atStartOfDay();
            LocalDateTime end = endDate.atTime(23, 59, 59);

            byte[] excel = reportService.generateOrdersExcel(start, end);

            String filename = "orders_" + startDate + "_" + endDate + ".xlsx";

            return ResponseEntity.ok()
                    .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + filename + "\"")
                    .header(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.CONTENT_DISPOSITION)
                    .contentType(MediaType.parseMediaType("application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"))
                    .contentLength(excel.length)
                    .body(excel);
        } catch (Exception e) {
            log.error("Ошибка генерации Excel отчёта: {}", e.getMessage(), e);
            return ResponseEntity.internalServerError().build();
        }
    }
}
