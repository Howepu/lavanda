package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.FreshnessReservation;
import com.omstu.inventoryservice.model.FreshnessReservationStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface FreshnessReservationRepository extends JpaRepository<FreshnessReservation, Long> {

    List<FreshnessReservation> findByFreshnessIdOrderByReservedAtAsc(Long freshnessId);

    List<FreshnessReservation> findByFreshnessIdAndStatusOrderByReservedAtAsc(Long freshnessId, FreshnessReservationStatus status);

    Optional<FreshnessReservation> findByFreshnessIdAndReferenceTypeAndReferenceIdAndStatus(
            Long freshnessId,
            String referenceType,
            Long referenceId,
            FreshnessReservationStatus status
    );

    @Query("SELECT r FROM FreshnessReservation r JOIN FETCH r.freshness f WHERE f.flowerId = :flowerId AND r.status = com.omstu.inventoryservice.model.FreshnessReservationStatus.ACTIVE ORDER BY f.expiryDate ASC, r.reservedAt ASC, r.id ASC")
    List<FreshnessReservation> findActiveReservationsByFlowerId(@Param("flowerId") Long flowerId);

    @Query("SELECT COALESCE(SUM(r.reservedQuantity), 0) FROM FreshnessReservation r WHERE r.freshness.id = :freshnessId AND r.status = com.omstu.inventoryservice.model.FreshnessReservationStatus.ACTIVE")
    int sumActiveReservedQuantityByFreshnessId(@Param("freshnessId") Long freshnessId);

    @Query("SELECT COALESCE(SUM(r.reservedQuantity), 0) FROM FreshnessReservation r WHERE r.freshness.flowerId = :flowerId AND r.status = com.omstu.inventoryservice.model.FreshnessReservationStatus.ACTIVE")
    int sumActiveReservedQuantityByFlowerId(@Param("flowerId") Long flowerId);
}