package com.omstu.bouquetservice.repository;

import com.omstu.bouquetservice.model.Bouquet;
import com.omstu.bouquetservice.model.BouquetStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.List;

@Repository
public interface BouquetRepository extends JpaRepository<Bouquet, Long> {

    Page<Bouquet> findByStatus(BouquetStatus status, Pageable pageable);

    List<Bouquet> findByOrderId(Long orderId);

    List<Bouquet> findByFloristId(Long floristId);

    Page<Bouquet> findByFloristIdAndStatus(Long floristId, BouquetStatus status, Pageable pageable);

    @Query("SELECT b FROM Bouquet b WHERE b.status IN :statuses")
    Page<Bouquet> findByStatusIn(@Param("statuses") List<BouquetStatus> statuses, Pageable pageable);

    @Query("SELECT b FROM Bouquet b WHERE b.createdAt BETWEEN :startDate AND :endDate")
    List<Bouquet> findByDateRange(@Param("startDate") LocalDateTime startDate,
                                   @Param("endDate") LocalDateTime endDate);

    @Query("SELECT COUNT(b) FROM Bouquet b WHERE b.status = :status")
    long countByStatus(@Param("status") BouquetStatus status);

    @Query("SELECT COUNT(b) FROM Bouquet b WHERE b.floristId = :floristId AND b.status = 'ASSEMBLED'")
    long countAssembledByFlorist(@Param("floristId") Long floristId);
}

