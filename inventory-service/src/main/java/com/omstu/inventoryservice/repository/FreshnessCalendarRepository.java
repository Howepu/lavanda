package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.FreshnessCalendar;
import com.omstu.inventoryservice.model.BatchLifecycleStatus;
import com.omstu.inventoryservice.model.FreshnessStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

@Repository
public interface FreshnessCalendarRepository extends JpaRepository<FreshnessCalendar, Long> {

    Optional<FreshnessCalendar> findByBatchNumber(String batchNumber);

    List<FreshnessCalendar> findByBatchNumberIn(Collection<String> batchNumbers);

    List<FreshnessCalendar> findByFreshnessStatus(FreshnessStatus status);

    List<FreshnessCalendar> findByLifecycleStatus(BatchLifecycleStatus status);

    List<FreshnessCalendar> findByIsSoldFalse();

    List<FreshnessCalendar> findByIsSoldFalseAndFreshnessStatus(FreshnessStatus status);

    @Query("SELECT fc FROM FreshnessCalendar fc WHERE fc.isSold = false AND fc.expiryDate BETWEEN :startDate AND :endDate ORDER BY fc.expiryDate ASC")
    List<FreshnessCalendar> findExpiringSoon(@Param("startDate") LocalDate startDate, @Param("endDate") LocalDate endDate);

    @Query("SELECT fc FROM FreshnessCalendar fc WHERE fc.isSold = false AND fc.expiryDate < :date")
    List<FreshnessCalendar> findExpired(@Param("date") LocalDate date);

    @Query("SELECT fc FROM FreshnessCalendar fc WHERE fc.isSold = false ORDER BY fc.expiryDate ASC")
    List<FreshnessCalendar> findAllUnsoldOrderByExpiry();

    List<FreshnessCalendar> findByFlowerIdAndIsSoldFalseOrderByExpiryDateAsc(Long flowerId);

    @Query("SELECT fc FROM FreshnessCalendar fc WHERE fc.flowerId = :flowerId AND fc.isSold = false AND fc.freshnessStatus != 'EXPIRED' AND (fc.quantity - COALESCE(fc.reservedQuantity, 0)) > 0 ORDER BY fc.expiryDate ASC")
    List<FreshnessCalendar> findOldestActiveBatchByFlowerId(@Param("flowerId") Long flowerId);

    @Query("SELECT fc FROM FreshnessCalendar fc WHERE fc.flowerId = :flowerId AND fc.isSold = false AND fc.discountPercentage > 0 ORDER BY fc.discountPercentage DESC")
    List<FreshnessCalendar> findUnsoldWithDiscountByFlowerId(@Param("flowerId") Long flowerId);

    @Query("SELECT fc FROM FreshnessCalendar fc WHERE fc.isSold = false AND fc.freshnessStatus IN :statuses ORDER BY fc.expiryDate ASC")
    List<FreshnessCalendar> findByStatusIn(@Param("statuses") List<FreshnessStatus> statuses);

    /**
     * Сумма quantity по всем непроданным партиям данного цветка.
     */
    @Query("SELECT COALESCE(SUM(CASE WHEN fc.quantity > COALESCE(fc.reservedQuantity, 0) THEN fc.quantity - COALESCE(fc.reservedQuantity, 0) ELSE 0 END), 0) FROM FreshnessCalendar fc WHERE fc.flowerId = :flowerId AND fc.isSold = false")
    int sumQuantityByFlowerIdAndIsSoldFalse(@Param("flowerId") Long flowerId);

    /**
     * Возвращает все завершённые партии (проданные, списанные, просроченные) —
     * обучающие данные для ML-модели.
     * Критерий: isSold = true ИЛИ expiryDate < сейчас.
     */
    @Query("SELECT fc FROM FreshnessCalendar fc LEFT JOIN FETCH fc.flower f LEFT JOIN FETCH f.category " +
           "WHERE fc.isSold = true OR fc.expiryDate < :today " +
           "ORDER BY fc.updatedAt DESC")
    List<FreshnessCalendar> findCompletedBatches(@Param("today") LocalDate today);
}
