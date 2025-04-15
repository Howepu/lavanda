package com.omstu.lavanda.finance.dto.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class ProcurementEvent {
    private Long procurementId;
    private String procurementNumber;
    private Long supplierId;
    private String supplierName;
    private String status;
    private BigDecimal totalAmount;
    private BigDecimal deliveryCost;
    private BigDecimal discountAmount;
    private BigDecimal finalAmount;
    private LocalDate expectedDeliveryDate;
    private LocalDate actualDeliveryDate;
    private String paymentStatus;
    private LocalDateTime paidAt;
    private List<ProcurementItemEvent> items;
    private String eventType;
    private LocalDateTime eventTimestamp;
}
