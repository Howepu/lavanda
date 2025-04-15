package com.omstu.lavanda.finance.dto.event;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Data
@Builder
@NoArgsConstructor
@AllArgsConstructor
public class InventoryWriteOffEvent {
    private Long writeOffId;
    private Long productId;
    private String productName;
    private String productCategory;
    private Integer quantity;
    private BigDecimal costPrice;
    private BigDecimal totalCost;
    private String reason;
    private LocalDateTime writeOffDate;
    private String eventType;
    private LocalDateTime eventTimestamp;
}
