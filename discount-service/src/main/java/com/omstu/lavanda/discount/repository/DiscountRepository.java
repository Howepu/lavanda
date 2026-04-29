package com.omstu.lavanda.discount.repository;

import com.omstu.lavanda.discount.model.Discount;
import com.omstu.lavanda.discount.model.DiscountStatus;
import com.omstu.lavanda.discount.model.DiscountTriggerType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

/**
 * Репозиторий для работы со скидками/промокодами
 */
@Repository
public interface DiscountRepository extends JpaRepository<Discount, Long> {

    /**
     * Найти скидку по промокоду
     */
    Optional<Discount> findByPromoCode(String promoCode);

    /**
     * Найти скидку по промокоду (без учёта регистра)
     */
    Optional<Discount> findByPromoCodeIgnoreCase(String promoCode);

    /**
     * Проверить существование промокода
     */
    boolean existsByPromoCode(String promoCode);

    /**
     * Проверить существование промокода (без учёта регистра)
     */
    boolean existsByPromoCodeIgnoreCase(String promoCode);

    /**
     * Найти скидки по статусу
     */
    List<Discount> findByStatus(DiscountStatus status);

    /**
     * Найти скидки по статусу с пагинацией
     */
    Page<Discount> findByStatus(DiscountStatus status, Pageable pageable);

    /**
     * Найти все активные скидки
     */
    @Query("SELECT d FROM Discount d WHERE d.status = 'ACTIVE' " +
           "AND d.startDate <= :date AND d.endDate >= :date " +
           "AND (d.usageLimit IS NULL OR d.usageCount < d.usageLimit)")
    List<Discount> findActiveDiscounts(@Param("date") LocalDate date);

    /**
     * Найти активные скидки с пагинацией
     */
    @Query("SELECT d FROM Discount d WHERE d.status = 'ACTIVE' " +
           "AND d.startDate <= :date AND d.endDate >= :date " +
           "AND (d.usageLimit IS NULL OR d.usageCount < d.usageLimit)")
    Page<Discount> findActiveDiscounts(@Param("date") LocalDate date, Pageable pageable);

    /**
     * Найти запланированные скидки (ещё не начались)
     */
    @Query("SELECT d FROM Discount d WHERE d.startDate > :date " +
           "AND d.status IN ('ACTIVE', 'SCHEDULED')")
    List<Discount> findScheduledDiscounts(@Param("date") LocalDate date);

    /**
     * Найти запланированные скидки с пагинацией
     */
    @Query("SELECT d FROM Discount d WHERE d.startDate > :date " +
           "AND d.status IN ('ACTIVE', 'SCHEDULED')")
    Page<Discount> findScheduledDiscounts(@Param("date") LocalDate date, Pageable pageable);

    /**
     * Найти завершённые скидки
     */
    @Query("SELECT d FROM Discount d WHERE d.endDate < :date OR d.status IN ('EXPIRED', 'EXHAUSTED')")
    List<Discount> findExpiredDiscounts(@Param("date") LocalDate date);

    /**
     * Найти завершённые скидки с пагинацией
     */
    @Query("SELECT d FROM Discount d WHERE d.endDate < :date OR d.status IN ('EXPIRED', 'EXHAUSTED')")
    Page<Discount> findExpiredDiscounts(@Param("date") LocalDate date, Pageable pageable);

    /**
     * Найти скидки по категории товаров
     */
    List<Discount> findByCategoryId(Long categoryId);

    /**
     * Найти скидки, действительные на указанную дату
     */
    @Query("SELECT d FROM Discount d WHERE d.startDate <= :date AND d.endDate >= :date")
    List<Discount> findValidOnDate(@Param("date") LocalDate date);

    /**
     * Подсчитать количество активных скидок
     */
    @Query("SELECT COUNT(d) FROM Discount d WHERE d.status = 'ACTIVE' " +
           "AND d.startDate <= :date AND d.endDate >= :date " +
           "AND (d.usageLimit IS NULL OR d.usageCount < d.usageLimit)")
    long countActiveDiscounts(@Param("date") LocalDate date);

    /**
     * Подсчитать количество запланированных скидок
     */
    @Query("SELECT COUNT(d) FROM Discount d WHERE d.startDate > :date " +
           "AND d.status IN ('ACTIVE', 'SCHEDULED')")
    long countScheduledDiscounts(@Param("date") LocalDate date);

    /**
     * Подсчитать количество завершённых скидок
     */
    @Query("SELECT COUNT(d) FROM Discount d WHERE d.endDate < :date OR d.status IN ('EXPIRED', 'EXHAUSTED')")
    long countExpiredDiscounts(@Param("date") LocalDate date);

    /**
     * Получить общее количество использований всех скидок
     */
    @Query("SELECT COALESCE(SUM(d.usageCount), 0) FROM Discount d")
    long getTotalUsageCount();

    /**
     * Найти самую популярную скидку (по количеству использований)
     */
    @Query("SELECT d FROM Discount d WHERE d.usageCount > 0 ORDER BY d.usageCount DESC")
    List<Discount> findMostPopularDiscounts(Pageable pageable);

    /**
     * Поиск скидок по имени или промокоду
     */
    @Query("SELECT d FROM Discount d WHERE LOWER(d.name) LIKE LOWER(CONCAT('%', :query, '%')) " +
           "OR LOWER(d.promoCode) LIKE LOWER(CONCAT('%', :query, '%'))")
    Page<Discount> searchByNameOrPromoCode(@Param("query") String query, Pageable pageable);

    /**
     * Найти скидки, которые скоро истекут
     */
    @Query("SELECT d FROM Discount d WHERE d.status = 'ACTIVE' " +
           "AND d.endDate BETWEEN :today AND :endDate")
    List<Discount> findExpiringDiscounts(@Param("today") LocalDate today, @Param("endDate") LocalDate endDate);

    /**
     * Найти активные скидки по типу триггера
     */
    @Query("SELECT d FROM Discount d WHERE d.triggerType = :triggerType " +
           "AND d.status = 'ACTIVE' " +
           "AND d.startDate <= :date AND d.endDate >= :date " +
           "AND (d.usageLimit IS NULL OR d.usageCount < d.usageLimit)")
    List<Discount> findActiveByTriggerType(@Param("triggerType") DiscountTriggerType triggerType,
                                           @Param("date") LocalDate date);
}
