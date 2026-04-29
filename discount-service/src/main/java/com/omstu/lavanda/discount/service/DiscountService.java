package com.omstu.lavanda.discount.service;

import com.omstu.lavanda.discount.dto.ApplyPromoCodeRequest;
import com.omstu.lavanda.discount.dto.ApplyPromoCodeResponse;
import com.omstu.lavanda.discount.dto.DiscountStatisticsDto;
import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountTriggerType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

/**
 * Сервис для управления скидками/промокодами в цветочной мастерской LAVANDA
 */
public interface DiscountService {

    /**
     * Создать новую скидку
     */
    Discount createDiscount(Discount discount);

    /**
     * Получить скидку по ID
     */
    Optional<Discount> getDiscountById(Long id);

    /**
     * Получить скидку по промокоду
     */
    Optional<Discount> getDiscountByPromoCode(String promoCode);

    /**
     * Получить все скидки с пагинацией
     */
    Page<Discount> getAllDiscounts(Pageable pageable);

    /**
     * Получить скидки по статусу
     */
    List<Discount> getDiscountsByStatus(DiscountStatus status);

    /**
     * Получить скидки по статусу с пагинацией
     */
    Page<Discount> getDiscountsByStatus(DiscountStatus status, Pageable pageable);

    /**
     * Получить активные скидки
     */
    List<Discount> getActiveDiscounts();

    /**
     * Получить активные скидки с пагинацией
     */
    Page<Discount> getActiveDiscounts(Pageable pageable);

    /**
     * Получить запланированные скидки
     */
    List<Discount> getScheduledDiscounts();

    /**
     * Получить запланированные скидки с пагинацией
     */
    Page<Discount> getScheduledDiscounts(Pageable pageable);

    /**
     * Получить завершённые скидки
     */
    List<Discount> getExpiredDiscounts();

    /**
     * Получить завершённые скидки с пагинацией
     */
    Page<Discount> getExpiredDiscounts(Pageable pageable);

    /**
     * Обновить скидку
     */
    Discount updateDiscount(Discount discount);

    /**
     * Изменить статус скидки
     */
    Discount updateDiscountStatus(Long discountId, DiscountStatus newStatus);

    /**
     * Активировать скидку
     */
    Discount activateDiscount(Long discountId);

    /**
     * Приостановить скидку
     */
    Discount pauseDiscount(Long discountId);

    /**
     * Удалить скидку
     */
    void deleteDiscount(Long discountId);

    /**
     * Применить промокод к заказу
     */
    ApplyPromoCodeResponse applyPromoCode(ApplyPromoCodeRequest request);

    /**
     * Проверить валидность промокода
     */
    boolean isPromoCodeValid(String promoCode);

    /**
     * Рассчитать размер скидки для суммы
     */
    BigDecimal calculateDiscountAmount(String promoCode, BigDecimal orderAmount, Long categoryId);

    /**
     * Увеличить счётчик использований промокода
     */
    void incrementUsageCount(String promoCode);

    /**
     * Проверить существование промокода
     */
    boolean promoCodeExists(String promoCode);

    /**
     * Поиск скидок по имени или промокоду
     */
    Page<Discount> searchDiscounts(String query, Pageable pageable);

    /**
     * Получить статистику по скидкам
     */
    DiscountStatisticsDto getDiscountStatistics();

    /**
     * Найти скидки по категории товаров
     */
    List<Discount> getDiscountsByCategory(Long categoryId);

    /**
     * Получить скидки, которые скоро истекут (в течение указанных дней)
     */
    List<Discount> getExpiringDiscounts(int daysUntilExpiry);

    /**
     * Обновить статусы скидок на основе текущей даты
     * (для планировщика)
     */
    void updateDiscountStatuses();

    /**
     * Получить активные скидки по типу триггера
     */
    List<Discount> getDiscountsByTriggerType(DiscountTriggerType triggerType);
}
