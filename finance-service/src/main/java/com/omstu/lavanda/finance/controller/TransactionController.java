package com.omstu.lavanda.finance.controller;

import com.omstu.lavanda.finance.dto.CreateTransactionRequest;
import com.omstu.lavanda.finance.dto.TransactionDto;
import com.omstu.lavanda.finance.model.TransactionStatus;
import com.omstu.lavanda.finance.model.TransactionType;
import com.omstu.lavanda.finance.service.TransactionService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

@Slf4j
@RestController
@RequestMapping("/api/transactions")
@RequiredArgsConstructor
@Tag(name = "Financial Transactions", description = "API для управления финансовыми транзакциями")
public class TransactionController {

    private final TransactionService transactionService;

    @Operation(summary = "Создать транзакцию")
    @PostMapping
    public ResponseEntity<TransactionDto> createTransaction(@Valid @RequestBody CreateTransactionRequest request) {
        return ResponseEntity.status(HttpStatus.CREATED).body(transactionService.createTransaction(request));
    }

    @Operation(summary = "Получить транзакцию по ID")
    @GetMapping("/{id}")
    public ResponseEntity<TransactionDto> getTransactionById(@PathVariable Long id) {
        return ResponseEntity.ok(transactionService.getTransactionById(id));
    }

    @Operation(summary = "Получить транзакции за период")
    @GetMapping
    public ResponseEntity<Page<TransactionDto>> getTransactionsByDateRange(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size) {
        Pageable pageable = PageRequest.of(page, size);
        return ResponseEntity.ok(transactionService.getTransactionsByDateRange(startDate, endDate, pageable));
    }

    @Operation(summary = "Получить транзакции по типу")
    @GetMapping("/type/{type}")
    public ResponseEntity<List<TransactionDto>> getTransactionsByType(
            @PathVariable TransactionType type,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(transactionService.getTransactionsByTypeAndDateRange(type, startDate, endDate));
    }

    @Operation(summary = "Получить транзакции по заказу")
    @GetMapping("/order/{orderId}")
    public ResponseEntity<List<TransactionDto>> getTransactionsByOrderId(@PathVariable Long orderId) {
        return ResponseEntity.ok(transactionService.getTransactionsByOrderId(orderId));
    }

    @Operation(summary = "Обновить статус транзакции")
    @PatchMapping("/{id}/status")
    public ResponseEntity<TransactionDto> updateTransactionStatus(
            @PathVariable Long id,
            @RequestParam TransactionStatus status) {
        return ResponseEntity.ok(transactionService.updateTransactionStatus(id, status));
    }

    @Operation(summary = "Удалить транзакцию")
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteTransaction(@PathVariable Long id) {
        transactionService.deleteTransaction(id);
        return ResponseEntity.noContent().build();
    }

    @Operation(summary = "Получить общий доход за период")
    @GetMapping("/stats/income")
    public ResponseEntity<BigDecimal> getTotalIncome(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(transactionService.getTotalIncomeForPeriod(startDate, endDate));
    }

    @Operation(summary = "Получить общие расходы за период")
    @GetMapping("/stats/expenses")
    public ResponseEntity<BigDecimal> getTotalExpenses(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(transactionService.getTotalExpensesForPeriod(startDate, endDate));
    }

    @Operation(summary = "Получить чистую прибыль за период")
    @GetMapping("/stats/profit")
    public ResponseEntity<BigDecimal> getNetProfit(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate startDate,
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate endDate) {
        return ResponseEntity.ok(transactionService.getNetProfitForPeriod(startDate, endDate));
    }

    @Operation(summary = "Получить автоматически созданные транзакции")
    @GetMapping("/auto-generated")
    public ResponseEntity<List<TransactionDto>> getAutoGeneratedTransactions() {
        return ResponseEntity.ok(transactionService.getAutoGeneratedTransactions());
    }

    @Operation(summary = "Получить транзакции по связанному объекту")
    @GetMapping("/reference/{referenceType}/{referenceId}")
    public ResponseEntity<List<TransactionDto>> getTransactionsByReference(
            @PathVariable String referenceType,
            @PathVariable String referenceId) {
        return ResponseEntity.ok(transactionService.getTransactionsByReference(referenceType, referenceId));
    }
}
