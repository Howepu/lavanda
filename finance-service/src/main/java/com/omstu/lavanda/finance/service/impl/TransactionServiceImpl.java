package com.omstu.lavanda.finance.service.impl;

import com.omstu.lavanda.finance.dto.CreateTransactionRequest;
import com.omstu.lavanda.finance.dto.TransactionDto;
import com.omstu.lavanda.finance.model.Category;
import com.omstu.lavanda.finance.model.Transaction;
import com.omstu.lavanda.finance.model.TransactionStatus;
import com.omstu.lavanda.finance.model.TransactionType;
import com.omstu.lavanda.finance.repository.CategoryRepository;
import com.omstu.lavanda.finance.repository.TransactionRepository;
import com.omstu.lavanda.finance.service.TransactionService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDate;
import java.util.List;
import java.util.stream.Collectors;

@Slf4j
@Service
@RequiredArgsConstructor
@Transactional
public class TransactionServiceImpl implements TransactionService {

    private final TransactionRepository transactionRepository;
    private final CategoryRepository categoryRepository;

    @Override
    public TransactionDto createTransaction(CreateTransactionRequest request) {
        log.info("Создание транзакции типа {} на сумму {}", request.getTransactionType(), request.getAmount());

        Transaction transaction = new Transaction();
        transaction.setTransactionType(request.getTransactionType());
        transaction.setAmount(request.getAmount());
        transaction.setTransactionDate(request.getTransactionDate());
        transaction.setDescription(request.getDescription());
        transaction.setOrderId(request.getOrderId());
        transaction.setOrderNumber(request.getOrderNumber());
        transaction.setCustomerName(request.getCustomerName());
        transaction.setCounterparty(request.getCounterparty());
        transaction.setPaymentMethod(request.getPaymentMethod());
        transaction.setIsTaxable(request.getIsTaxable());
        transaction.setStatus(TransactionStatus.COMPLETED);

        // Устанавливаем категорию
        if (request.getCategoryId() != null) {
            Category category = categoryRepository.findById(request.getCategoryId())
                    .orElseThrow(() -> new RuntimeException("Категория не найдена"));
            transaction.setCategory(category);
        }

        // Расчёт НДС для доходов
        if (request.getIsTaxable() && request.getTransactionType() == TransactionType.INCOME) {
            BigDecimal vatRate = new BigDecimal("0.20"); // 20% VAT
            BigDecimal vatAmount = request.getAmount()
                    .multiply(vatRate)
                    .divide(new BigDecimal("1.20"), 2, RoundingMode.HALF_UP);
            transaction.setVatAmount(vatAmount);
        }

        Transaction saved = transactionRepository.save(transaction);
        log.info("Транзакция создана с ID: {} и номером: {}", saved.getId(), saved.getTransactionNumber());

        return mapToDto(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public TransactionDto getTransactionById(Long id) {
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Транзакция не найдена"));
        return mapToDto(transaction);
    }

    @Override
    @Transactional(readOnly = true)
    public TransactionDto getTransactionByNumber(String transactionNumber) {
        Transaction transaction = transactionRepository.findByTransactionNumber(transactionNumber)
                .orElseThrow(() -> new RuntimeException("Транзакция не найдена"));
        return mapToDto(transaction);
    }

    @Override
    @Transactional(readOnly = true)
    public Page<TransactionDto> getTransactionsByDateRange(LocalDate startDate, LocalDate endDate, Pageable pageable) {
        return transactionRepository.findByTransactionDateBetweenOrderByTransactionDateDesc(startDate, endDate, pageable)
                .map(this::mapToDto);
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransactionDto> getTransactionsByTypeAndDateRange(TransactionType type, LocalDate startDate, LocalDate endDate) {
        return transactionRepository.findByTransactionTypeAndTransactionDateBetween(type, startDate, endDate)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    @Transactional(readOnly = true)
    public List<TransactionDto> getTransactionsByOrderId(Long orderId) {
        return transactionRepository.findByOrderId(orderId)
                .stream()
                .map(this::mapToDto)
                .collect(Collectors.toList());
    }

    @Override
    public TransactionDto updateTransactionStatus(Long id, TransactionStatus status) {
        log.info("Обновление статуса транзакции {} на {}", id, status);
        Transaction transaction = transactionRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Транзакция не найдена"));
        transaction.setStatus(status);
        return mapToDto(transactionRepository.save(transaction));
    }

    @Override
    public void deleteTransaction(Long id) {
        log.info("Удаление транзакции {}", id);
        if (!transactionRepository.existsById(id)) {
            throw new RuntimeException("Транзакция не найдена");
        }
        transactionRepository.deleteById(id);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getTotalIncomeForPeriod(LocalDate startDate, LocalDate endDate) {
        return transactionRepository.sumIncomeForPeriod(startDate, endDate);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getTotalExpensesForPeriod(LocalDate startDate, LocalDate endDate) {
        return transactionRepository.sumExpensesForPeriod(startDate, endDate);
    }

    @Override
    @Transactional(readOnly = true)
    public BigDecimal getNetProfitForPeriod(LocalDate startDate, LocalDate endDate) {
        BigDecimal income = getTotalIncomeForPeriod(startDate, endDate);
        BigDecimal expenses = getTotalExpensesForPeriod(startDate, endDate);
        return income.subtract(expenses);
    }

    private TransactionDto mapToDto(Transaction transaction) {
        return TransactionDto.builder()
                .id(transaction.getId())
                .transactionNumber(transaction.getTransactionNumber())
                .transactionType(transaction.getTransactionType())
                .transactionTypeDisplayName(transaction.getTransactionType().getDisplayName())
                .status(transaction.getStatus())
                .statusDisplayName(transaction.getStatus().getDisplayName())
                .amount(transaction.getAmount())
                .currency(transaction.getCurrency())
                .description(transaction.getDescription())
                .categoryId(transaction.getCategory() != null ? transaction.getCategory().getId() : null)
                .categoryName(transaction.getCategory() != null ? transaction.getCategory().getName() : null)
                .transactionDate(transaction.getTransactionDate())
                .orderId(transaction.getOrderId())
                .orderNumber(transaction.getOrderNumber())
                .customerName(transaction.getCustomerName())
                .counterparty(transaction.getCounterparty())
                .paymentMethod(transaction.getPaymentMethod())
                .isTaxable(transaction.getIsTaxable())
                .vatAmount(transaction.getVatAmount())
                .createdAt(transaction.getCreatedAt())
                .build();
    }

    @Override
    public List<TransactionDto> getAutoGeneratedTransactions() {
        log.info("Получение автоматически созданных транзакций");
        return transactionRepository.findByIsAutoGeneratedTrue()
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }

    @Override
    public List<TransactionDto> getTransactionsByReference(String referenceType, String referenceId) {
        log.info("Получение транзакций для {}: {}", referenceType, referenceId);
        return transactionRepository.findByReferenceIdAndReferenceType(referenceId, referenceType)
                .stream()
                .map(this::convertToDto)
                .collect(Collectors.toList());
    }
}
