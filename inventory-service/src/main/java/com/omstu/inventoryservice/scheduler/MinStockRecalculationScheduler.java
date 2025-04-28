package com.omstu.inventoryservice.scheduler;

import com.omstu.inventoryservice.service.MinStockRecalculationService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.LocalDate;

@Slf4j
@Component
@RequiredArgsConstructor
public class MinStockRecalculationScheduler {

    private final MinStockRecalculationService recalculationService;

    @Scheduled(cron = "0 15 3 * * MON")
    public void recalculateWeekly() {
        log.info("Starting scheduled min_stock recalculation");
        recalculationService.recalculate(LocalDate.now());
    }
}
