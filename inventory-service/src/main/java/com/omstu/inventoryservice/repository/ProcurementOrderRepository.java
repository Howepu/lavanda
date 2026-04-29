package com.omstu.inventoryservice.repository;

import com.omstu.inventoryservice.model.ProcurementOrder;
import com.omstu.inventoryservice.model.ProcurementOrderStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ProcurementOrderRepository extends JpaRepository<ProcurementOrder, Long> {

    @Query("SELECT DISTINCT o FROM ProcurementOrder o LEFT JOIN FETCH o.supplier LEFT JOIN FETCH o.items ORDER BY o.orderDate DESC, o.id DESC")
    List<ProcurementOrder> findAllDetailed();

    @Query("SELECT DISTINCT o FROM ProcurementOrder o LEFT JOIN FETCH o.supplier LEFT JOIN FETCH o.items WHERE o.id = :id")
    Optional<ProcurementOrder> findDetailedById(@Param("id") Long id);

    boolean existsByStatus(ProcurementOrderStatus status);
}