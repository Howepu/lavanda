package com.omstu.lavanda.finance.dto;

import com.omstu.lavanda.finance.model.TransactionType;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class CreateTransactionRequest {

    @NotNull(message = "Тип транзакции обязателен")
    private TransactionType transactionType;

    @NotNull(message = "Сумма обязательна")
    @Positive(message = "Сумма должна быть положительной")
    private BigDecimal amount;

    private Long categoryId;

    private String description;

    @NotNull(message = "Дата транзакции обязательна")
    private LocalDate transactionDate;

    private Long orderId;
    private String orderNumber;
    private String customerName;
    private String counterparty;
    private String paymentMethod;
    private Boolean isTaxable = true;
}
