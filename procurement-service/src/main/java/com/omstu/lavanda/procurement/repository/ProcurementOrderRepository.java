package com.omstu.lavanda.procurement.repository;

import com.omstu.lavanda.procurement.model.ProcurementOrder;
import com.omstu.lavanda.procurement.model.ProcurementStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Repository
public interface ProcurementOrderRepository extends JpaRepository<ProcurementOrder, Long> {

    Optional<ProcurementOrder> findByOrderNumber(String orderNumber);

    List<ProcurementOrder> findByStatus(ProcurementStatus status);

    List<ProcurementOrder> findBySupplierId(Long supplierId);

    List<ProcurementOrder> findBySupplierIdAndStatus(Long supplierId, ProcurementStatus status);

    @Query("SELECT po FROM ProcurementOrder po WHERE po.createdAt BETWEEN :startDate AND :endDate")
    List<ProcurementOrder> findByDateRange(@Param("startDate") LocalDateTime startDate, @Param("endDate") LocalDateTime endDate);

    @Query("SELECT po FROM ProcurementOrder po WHERE po.status = :status AND po.expectedDeliveryDate <= :date")
    List<ProcurementOrder> findOverdueByStatus(@Param("status") ProcurementStatus status, @Param("date") LocalDateTime date);

    @Query("SELECT COUNT(po) FROM ProcurementOrder po WHERE po.supplier.id = :supplierId AND po.status = 'RECEIVED'")
    Long countReceivedBySupplier(@Param("supplierId") Long supplierId);

    @Query("SELECT SUM(po.finalAmount) FROM ProcurementOrder po WHERE po.supplier.id = :supplierId AND po.status = 'RECEIVED' AND po.paymentStatus = 'PAID'")
    Double sumPaidAmountBySupplier(@Param("supplierId") Long supplierId);
}
