package com.omstu.inventoryservice.scheduler;

import com.omstu.inventoryservice.service.FreshnessCalendarService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Slf4j
@Component
@RequiredArgsConstructor
public class FreshnessUpdateScheduler {

    private final FreshnessCalendarService freshnessService;

    /**
     * Обновление статусов свежести каждый день в 6:00
     */
    @Scheduled(cron = "0 0 6 * * *")
    public void updateFreshnessStatuses() {
        log.info("Starting scheduled freshness status update");
        
        try {
            int updated = freshnessService.updateAllFreshnessStatuses();
            log.info("Scheduled freshness update completed. Updated {} items", updated);
        } catch (Exception e) {
            log.error("Error during scheduled freshness update", e);
        }
    }

    /**
     * Обновление статусов каждые 4 часа в течение рабочего дня
     */
    @Scheduled(cron = "0 0 */4 * * *")
    public void periodicUpdate() {
        log.debug("Periodic freshness status check");
        
        try {
            freshnessService.updateAllFreshnessStatuses();
        } catch (Exception e) {
            log.error("Error during periodic freshness update", e);
        }
    }
}
