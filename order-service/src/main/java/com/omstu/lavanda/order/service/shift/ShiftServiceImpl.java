package com.omstu.lavanda.order.service.shift;

import com.omstu.lavanda.order.dto.shift.ShiftDto;
import com.omstu.lavanda.order.model.shift.Shift;
import com.omstu.lavanda.order.model.shift.ShiftStatus;
import com.omstu.lavanda.order.repository.shift.ShiftRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.Authentication;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;

@Slf4j
@Service
@RequiredArgsConstructor
public class ShiftServiceImpl implements ShiftService {

    private final ShiftRepository shiftRepository;

    @Override
    @Transactional
    public ShiftDto openShift() {
        return shiftRepository.findFirstByStatusOrderByOpenedAtDesc(ShiftStatus.OPEN)
            .map(this::mapToDto)
            .orElseGet(() -> {
                Long cashierId = 1L; // default
                String cashierName = "System"; // default
                
                Authentication auth = SecurityContextHolder.getContext().getAuthentication();
                if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
                    cashierName = auth.getName();
                    try {
                        Object principal = auth.getPrincipal();
                        if (principal instanceof String) {
                            cashierId = Long.parseLong((String) principal);
                        }
                    } catch (NumberFormatException ignored) {}
                }

                Shift newShift = Shift.builder()
                        .status(ShiftStatus.OPEN)
                        .openedAt(LocalDateTime.now())
                        .cashierId(cashierId)
                        .cashierName(cashierName)
                        .totalSales(BigDecimal.ZERO)
                        .totalOrders(0)
                        .cashAmount(BigDecimal.ZERO)
                        .cardAmount(BigDecimal.ZERO)
                        .build();

                log.info("Shift opened by cashier: {} ({})", cashierName, cashierId);
                return mapToDto(shiftRepository.save(newShift));
            });
    }

    @Override
    @Transactional
    public ShiftDto closeShift() {
        return shiftRepository.findFirstByStatusOrderByOpenedAtDesc(ShiftStatus.OPEN)
            .map(shift -> {
                shift.setStatus(ShiftStatus.CLOSED);
                shift.setClosedAt(LocalDateTime.now());
                log.info("Shift ID {} closed.", shift.getId());
                return mapToDto(shiftRepository.save(shift));
            })
            .orElseThrow(() -> new RuntimeException("No open shift found"));
    }

    @Override
    @Transactional(readOnly = true)
    public ShiftDto getCurrentShift() {
        return shiftRepository.findFirstByStatusOrderByOpenedAtDesc(ShiftStatus.OPEN)
                .map(this::mapToDto)
                .orElseGet(() -> ShiftDto.builder().isOpen(false).build());
    }

    @Override
    @Transactional(readOnly = true)
    public ShiftDto getXReport() {
        return getCurrentShift();
    }

    @Override
    @Transactional
    public void incrementSales(Long shiftId, BigDecimal amount, boolean isCash) {
        shiftRepository.findById(shiftId).ifPresent(shift -> {
            if (shift.getStatus() == ShiftStatus.OPEN) {
                shift.setTotalSales(shift.getTotalSales().add(amount));
                shift.setTotalOrders((shift.getTotalOrders() == null ? 0 : shift.getTotalOrders()) + 1);
                if (isCash) {
                    shift.setCashAmount(shift.getCashAmount().add(amount));
                } else {
                    shift.setCardAmount(shift.getCardAmount().add(amount));
                }
                shiftRepository.save(shift);
            }
        });
    }

    @Override
    @Transactional
    public void registerReturn(Long shiftId, BigDecimal amount, boolean isCash) {
        shiftRepository.findById(shiftId).ifPresent(shift -> {
            if (shift.getStatus() == ShiftStatus.OPEN) {
                int currentOrders = shift.getTotalOrders() == null ? 0 : shift.getTotalOrders();
                BigDecimal safeAmount = amount == null ? BigDecimal.ZERO : amount;
                BigDecimal currentTotalSales = shift.getTotalSales() == null ? BigDecimal.ZERO : shift.getTotalSales();
                BigDecimal newTotalSales = currentTotalSales.subtract(safeAmount).max(BigDecimal.ZERO);

                shift.setTotalSales(newTotalSales);
                shift.setTotalOrders(Math.max(0, currentOrders - 1));

                if (isCash) {
                    BigDecimal currentCash = shift.getCashAmount() == null ? BigDecimal.ZERO : shift.getCashAmount();
                    shift.setCashAmount(currentCash.subtract(safeAmount).max(BigDecimal.ZERO));
                } else {
                    BigDecimal currentCard = shift.getCardAmount() == null ? BigDecimal.ZERO : shift.getCardAmount();
                    shift.setCardAmount(currentCard.subtract(safeAmount).max(BigDecimal.ZERO));
                }

                shiftRepository.save(shift);
            }
        });
    }

    private ShiftDto mapToDto(Shift shift) {
        return ShiftDto.builder()
                .id(shift.getId())
                .status(shift.getStatus())
                .openedAt(shift.getOpenedAt())
                .closedAt(shift.getClosedAt())
                .cashierId(shift.getCashierId())
                .cashierName(shift.getCashierName())
                .totalSales(shift.getTotalSales())
                .totalOrders(shift.getTotalOrders())
                .cashAmount(shift.getCashAmount())
                .cardAmount(shift.getCardAmount())
                .isOpen(shift.getStatus() == ShiftStatus.OPEN)
                .build();
    }
}