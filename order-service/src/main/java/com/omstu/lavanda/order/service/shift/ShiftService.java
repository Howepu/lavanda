package com.omstu.lavanda.order.service.shift;

import com.omstu.lavanda.order.dto.shift.ShiftDto;

public interface ShiftService {
    ShiftDto openShift();
    ShiftDto closeShift();
    ShiftDto getCurrentShift();
    ShiftDto getXReport();
    void incrementSales(Long shiftId, java.math.BigDecimal amount, boolean isCash);
    void registerReturn(Long shiftId, java.math.BigDecimal amount, boolean isCash);
}