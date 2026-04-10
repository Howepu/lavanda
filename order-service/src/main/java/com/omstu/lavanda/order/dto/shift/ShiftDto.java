package com.omstu.lavanda.order.dto.shift;

import com.omstu.lavanda.order.model.shift.ShiftStatus;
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
public class ShiftDto {
    private Long id;
    private ShiftStatus status;
    private LocalDateTime openedAt;
    private LocalDateTime closedAt;
    private Long cashierId;
    private String cashierName;
    private BigDecimal totalSales;
    private Integer totalOrders;
    private BigDecimal cashAmount;
    private BigDecimal cardAmount;
    private boolean isOpen;
}