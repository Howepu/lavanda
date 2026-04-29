package com.omstu.lavanda.discount.service.impl;

import com.omstu.lavanda.discount.dto.ApplyPromoCodeRequest;
import com.omstu.lavanda.discount.dto.ApplyPromoCodeResponse;
import com.omstu.lavanda.discount.dto.DiscountStatisticsDto;
import com.omstu.lavanda.discount.exception.DiscountNotFoundException;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountTriggerType;
import com.omstu.lavanda.discount.repository.DiscountRepository;
import com.omstu.lavanda.discount.service.DiscountService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Реализация сервиса управления скидками/промокодами для LAVANDA ERP
 */
@Slf4j
@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class DiscountServiceImpl implements DiscountService {

    private final DiscountRepository discountRepository;

    @Override
    @Transactional
    public Discount createDiscount(Discount discount) {
        log.info("Создание новой скидки: {} с промокодом: {}", discount.getName(), discount.getPromoCode());
        
        // Проверяем уникальность промокода
        if (discountRepository.existsByPromoCodeIgnoreCase(discount.getPromoCode())) {
            throw new IllegalArgumentException("Промокод " + discount.getPromoCode() + " уже существует");
        }

        // Приводим промокод к верхнему регистру
        discount.setPromoCode(discount.getPromoCode().toUpperCase());

        // Инициализируем счётчик использований
        if (discount.getUsageCount() == null) {
            discount.setUsageCount(0);
        }

        // Обновляем статус на основе дат
        discount.updateStatusBasedOnDate();

        Discount savedDiscount = discountRepository.save(discount);
        log.info("Скидка создана с ID: {}", savedDiscount.getId());
        
        return savedDiscount;
    }

    @Override
    public Optional<Discount> getDiscountById(Long id) {
        log.debug("Поиск скидки по ID: {}", id);
        return discountRepository.findById(id);
    }

    @Override
    public Optional<Discount> getDiscountByPromoCode(String promoCode) {
        log.debug("Поиск скидки по промокоду: {}", promoCode);
        return discountRepository.findByPromoCodeIgnoreCase(promoCode);
    }

    @Override
    public Page<Discount> getAllDiscounts(Pageable pageable) {
        log.debug("Получение всех скидок с пагинацией: {}", pageable);
        return discountRepository.findAll(pageable);
    }

    @Override
    public List<Discount> getDiscountsByStatus(DiscountStatus status) {
        log.debug("Поиск скидок по статусу: {}", status);
        return discountRepository.findByStatus(status);
    }

    @Override
    public Page<Discount> getDiscountsByStatus(DiscountStatus status, Pageable pageable) {
        log.debug("Поиск скидок по статусу с пагинацией: {}", status);
        return discountRepository.findByStatus(status, pageable);
    }

    @Override
    public List<Discount> getActiveDiscounts() {
        log.debug("Получение активных скидок");
        return discountRepository.findActiveDiscounts(LocalDate.now());
    }

    @Override
    public Page<Discount> getActiveDiscounts(Pageable pageable) {
        log.debug("Получение активных скидок с пагинацией");
        return discountRepository.findActiveDiscounts(LocalDate.now(), pageable);
    }

    @Override
    public List<Discount> getScheduledDiscounts() {
        log.debug("Получение запланированных скидок");
        return discountRepository.findScheduledDiscounts(LocalDate.now());
    }

    @Override
    public Page<Discount> getScheduledDiscounts(Pageable pageable) {
        log.debug("Получение запланированных скидок с пагинацией");
        return discountRepository.findScheduledDiscounts(LocalDate.now(), pageable);
    }

    @Override
    public List<Discount> getExpiredDiscounts() {
        log.debug("Получение завершённых скидок");
        return discountRepository.findExpiredDiscounts(LocalDate.now());
    }

    @Override
    public Page<Discount> getExpiredDiscounts(Pageable pageable) {
        log.debug("Получение завершённых скидок с пагинацией");
        return discountRepository.findExpiredDiscounts(LocalDate.now(), pageable);
    }

    @Override
    @Transactional
    public Discount updateDiscount(Discount discount) {
        log.info("Обновление скидки с ID: {}", discount.getId());
        
        // Обновляем статус на основе дат
        discount.updateStatusBasedOnDate();
        
        return discountRepository.save(discount);
    }

    @Override
    @Transactional
    public Discount updateDiscountStatus(Long discountId, DiscountStatus newStatus) {
        log.info("Изменение статуса скидки ID: {} на {}", discountId, newStatus);
        
        Discount discount = discountRepository.findById(discountId)
                .orElseThrow(() -> new DiscountNotFoundException("Скидка с ID " + discountId + " не найдена"));
        
        discount.setStatus(newStatus);
        
        return discountRepository.save(discount);
    }

    @Override
    @Transactional
    public Discount activateDiscount(Long discountId) {
        log.info("Активация скидки с ID: {}", discountId);
        return updateDiscountStatus(discountId, DiscountStatus.ACTIVE);
    }

    @Override
    @Transactional
    public Discount pauseDiscount(Long discountId) {
        log.info("Приостановка скидки с ID: {}", discountId);
        return updateDiscountStatus(discountId, DiscountStatus.PAUSED);
    }

    @Override
    @Transactional
    public void deleteDiscount(Long discountId) {
        log.info("Удаление скидки с ID: {}", discountId);
        
        if (!discountRepository.existsById(discountId)) {
            throw new DiscountNotFoundException("Скидка с ID " + discountId + " не найдена");
        }
        
        discountRepository.deleteById(discountId);
        log.info("Скидка с ID: {} удалена", discountId);
    }

    @Override
    @Transactional
    public ApplyPromoCodeResponse applyPromoCode(ApplyPromoCodeRequest request) {
        log.info("Применение промокода: {} к сумме: {}", request.getPromoCode(), request.getOrderAmount());
        
        Optional<Discount> discountOpt = discountRepository.findByPromoCodeIgnoreCase(request.getPromoCode());
        
        if (discountOpt.isEmpty()) {
            log.warn("Промокод {} не найден", request.getPromoCode());
            return ApplyPromoCodeResponse.builder()
                    .applied(false)
                    .discountAmount(BigDecimal.ZERO)
                    .finalAmount(request.getOrderAmount())
                    .message("Промокод не найден")
                    .build();
        }

        Discount discount = discountOpt.get();

        // Проверяем активность
        if (!discount.isActive()) {
            String reason = getInactiveReason(discount);
            log.warn("Промокод {} неактивен: {}", request.getPromoCode(), reason);
            return ApplyPromoCodeResponse.builder()
                    .applied(false)
                    .discountAmount(BigDecimal.ZERO)
                    .finalAmount(request.getOrderAmount())
                    .message(reason)
                    .build();
        }

        // Проверяем категорию
        if (discount.getCategoryId() != null && request.getCategoryId() != null 
                && !discount.getCategoryId().equals(request.getCategoryId())) {
            log.warn("Промокод {} не применим к категории {}", request.getPromoCode(), request.getCategoryId());
            return ApplyPromoCodeResponse.builder()
                    .applied(false)
                    .discountAmount(BigDecimal.ZERO)
                    .finalAmount(request.getOrderAmount())
                    .message("Промокод не применим к данной категории товаров")
                    .build();
        }

        // Рассчитываем скидку
        BigDecimal discountAmount = discount.calculateDiscountAmount(request.getOrderAmount());
        
        if (discountAmount.compareTo(BigDecimal.ZERO) == 0) {
            String message = discount.getMinOrderAmount() != null 
                    ? "Минимальная сумма заказа для применения скидки: " + discount.getMinOrderAmount() + " ₽"
                    : "Скидка не может быть применена";
            
            return ApplyPromoCodeResponse.builder()
                    .applied(false)
                    .discountAmount(BigDecimal.ZERO)
                    .finalAmount(request.getOrderAmount())
                    .message(message)
                    .build();
        }

        BigDecimal finalAmount = request.getOrderAmount().subtract(discountAmount);

        discount.incrementUsageCount();
        discountRepository.save(discount);

        log.info("Промокод {} применён. Скидка: {}, итого: {}, использований: {}",
                request.getPromoCode(), discountAmount, finalAmount, discount.getUsageCount());

        return ApplyPromoCodeResponse.builder()
                .applied(true)
                .discountAmount(discountAmount)
                .finalAmount(finalAmount)
                .discountName(discount.getName())
                .discountId(discount.getId())
                .message("Промокод успешно применён")
                .build();
    }

    private String getInactiveReason(Discount discount) {
        LocalDate today = LocalDate.now();
        
        if (discount.getStatus() == DiscountStatus.PAUSED) {
            return "Промокод временно приостановлен";
        }
        if (discount.getStatus() == DiscountStatus.EXHAUSTED || discount.isExhausted()) {
            return "Лимит использований промокода исчерпан";
        }
        if (today.isBefore(discount.getStartDate())) {
            return "Промокод ещё не активен. Начало действия: " + discount.getStartDate();
        }
        if (today.isAfter(discount.getEndDate())) {
            return "Срок действия промокода истёк";
        }
        
        return "Промокод неактивен";
    }

    @Override
    public boolean isPromoCodeValid(String promoCode) {
        Optional<Discount> discountOpt = discountRepository.findByPromoCodeIgnoreCase(promoCode);
        return discountOpt.map(Discount::isActive).orElse(false);
    }

    @Override
    public BigDecimal calculateDiscountAmount(String promoCode, BigDecimal orderAmount, Long categoryId) {
        Optional<Discount> discountOpt = discountRepository.findByPromoCodeIgnoreCase(promoCode);
        
        if (discountOpt.isEmpty()) {
            return BigDecimal.ZERO;
        }

        Discount discount = discountOpt.get();

        // Проверяем категорию
        if (discount.getCategoryId() != null && categoryId != null 
                && !discount.getCategoryId().equals(categoryId)) {
            return BigDecimal.ZERO;
        }

        return discount.calculateDiscountAmount(orderAmount);
    }

    @Override
    @Transactional
    public void incrementUsageCount(String promoCode) {
        log.info("Увеличение счётчика использований для промокода: {}", promoCode);
        
        Discount discount = discountRepository.findByPromoCodeIgnoreCase(promoCode)
                .orElseThrow(() -> new DiscountNotFoundException("Промокод " + promoCode + " не найден"));
        
        discount.incrementUsageCount();
        discountRepository.save(discount);
        
        log.info("Счётчик использований промокода {} увеличен до {}", promoCode, discount.getUsageCount());
    }

    @Override
    public boolean promoCodeExists(String promoCode) {
        return discountRepository.existsByPromoCodeIgnoreCase(promoCode);
    }

    @Override
    public Page<Discount> searchDiscounts(String query, Pageable pageable) {
        log.debug("Поиск скидок по запросу: {}", query);
        return discountRepository.searchByNameOrPromoCode(query, pageable);
    }

    @Override
    public DiscountStatisticsDto getDiscountStatistics() {
        log.debug("Получение статистики по скидкам");
        
        LocalDate today = LocalDate.now();
        
        long activeCount = discountRepository.countActiveDiscounts(today);
        long scheduledCount = discountRepository.countScheduledDiscounts(today);
        long expiredCount = discountRepository.countExpiredDiscounts(today);
        long totalUsages = discountRepository.getTotalUsageCount();

        // Получаем самую популярную скидку
        List<Discount> mostPopular = discountRepository.findMostPopularDiscounts(PageRequest.of(0, 1));
        String mostPopularCode = mostPopular.isEmpty() ? null : mostPopular.get(0).getPromoCode();
        int mostPopularUsages = mostPopular.isEmpty() ? 0 : mostPopular.get(0).getUsageCount();

        // Расчёт общей суммы сэкономленных денег (упрощённый вариант)
        BigDecimal totalSavings = BigDecimal.ZERO;
        List<Discount> allDiscounts = discountRepository.findAll();
        for (Discount d : allDiscounts) {
            if (d.getUsageCount() > 0) {
                totalSavings = totalSavings.add(d.getDiscountValue().multiply(BigDecimal.valueOf(d.getUsageCount())));
            }
        }

        BigDecimal avgDiscount = allDiscounts.isEmpty() ? BigDecimal.ZERO :
                allDiscounts.stream()
                        .map(Discount::getDiscountValue)
                        .reduce(BigDecimal.ZERO, BigDecimal::add)
                        .divide(BigDecimal.valueOf(allDiscounts.size()), 2, java.math.RoundingMode.HALF_UP);

        return DiscountStatisticsDto.builder()
                .activeDiscountsCount(activeCount)
                .scheduledDiscountsCount(scheduledCount)
                .expiredDiscountsCount(expiredCount)
                .totalUsagesThisMonth(totalUsages)
                .totalSavingsAmount(totalSavings)
                .averageDiscountAmount(avgDiscount)
                .mostPopularPromoCode(mostPopularCode)
                .mostPopularPromoCodeUsages(mostPopularUsages)
                .build();
    }

    @Override
    public List<Discount> getDiscountsByCategory(Long categoryId) {
        log.debug("Получение скидок по категории: {}", categoryId);
        return discountRepository.findByCategoryId(categoryId);
    }

    @Override
    public List<Discount> getExpiringDiscounts(int daysUntilExpiry) {
        log.debug("Получение скидок, истекающих в течение {} дней", daysUntilExpiry);
        LocalDate today = LocalDate.now();
        LocalDate endDate = today.plusDays(daysUntilExpiry);
        return discountRepository.findExpiringDiscounts(today, endDate);
    }

    @Override
    public List<Discount> getDiscountsByTriggerType(DiscountTriggerType triggerType) {
        log.debug("Получение активных скидок по триггеру: {}", triggerType);
        return discountRepository.findActiveByTriggerType(triggerType, LocalDate.now());
    }

    @Override
    @Transactional
    @Scheduled(cron = "0 0 0 * * *") // Каждый день в полночь
    public void updateDiscountStatuses() {
        log.info("Запуск обновления статусов скидок");
        
        List<Discount> allDiscounts = discountRepository.findAll();
        int updated = 0;
        
        for (Discount discount : allDiscounts) {
            DiscountStatus oldStatus = discount.getStatus();
            discount.updateStatusBasedOnDate();
            
            if (oldStatus != discount.getStatus()) {
                discountRepository.save(discount);
                updated++;
                log.debug("Статус скидки {} изменён с {} на {}", 
                        discount.getPromoCode(), oldStatus, discount.getStatus());
            }
        }
        
        log.info("Обновление статусов завершено. Обновлено {} скидок", updated);
    }
}
