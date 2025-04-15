package com.omstu.lavanda.finance.dto;

import com.omstu.lavanda.finance.model.TransactionStatus;
import com.omstu.lavanda.finance.model.TransactionType;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TransactionDto {

    private Long id;
    private String transactionNumber;
    private TransactionType transactionType;
    private String transactionTypeDisplayName;
    private TransactionStatus status;
    private String statusDisplayName;
    private BigDecimal amount;
    private String currency;
    private String description;
    private Long categoryId;
    private String categoryName;
    private LocalDate transactionDate;
    private Long orderId;
    private String orderNumber;
    private String customerName;
    private String counterparty;
    private String paymentMethod;
    private Boolean isTaxable;
    private BigDecimal vatAmount;
    private LocalDateTime createdAt;
}
