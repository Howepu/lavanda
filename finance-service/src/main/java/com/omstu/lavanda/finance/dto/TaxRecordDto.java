package com.omstu.lavanda.finance.dto;

import com.omstu.lavanda.finance.model.TaxRecord;
import com.omstu.lavanda.finance.model.TaxType;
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
public class TaxRecordDto {

    private Long id;
    private TaxType taxType;
    private String taxTypeDisplayName;
    private String taxPeriod;
    private BigDecimal taxableAmount;
    private BigDecimal taxAmount;
    private BigDecimal taxRate;
    private BigDecimal paidAmount;
    private TaxRecord.TaxStatus status;
    private String statusDisplayName;
    private LocalDate dueDate;
    private LocalDate paidDate;
    private String description;
    private LocalDateTime createdAt;
}
