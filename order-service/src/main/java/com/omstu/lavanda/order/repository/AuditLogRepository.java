package com.omstu.lavanda.order.repository;

import com.omstu.lavanda.order.model.AuditLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;

/**
 * Репозиторий для работы с аудит-логами.
 */
@Repository
public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    Page<AuditLog> findByEntityTypeOrderByTimestampDesc(String entityType, Pageable pageable);

    Page<AuditLog> findByEntityTypeAndEntityIdOrderByTimestampDesc(
            String entityType, String entityId, Pageable pageable);

    Page<AuditLog> findByUsernameOrderByTimestampDesc(String username, Pageable pageable);

    Page<AuditLog> findByActionOrderByTimestampDesc(String action, Pageable pageable);

    @Query("SELECT a FROM AuditLog a WHERE a.timestamp BETWEEN :from AND :to ORDER BY a.timestamp DESC")
    Page<AuditLog> findByTimestampBetween(
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            Pageable pageable);

    @Query("SELECT a FROM AuditLog a WHERE " +
            "a.entityType = COALESCE(:entityType, a.entityType) AND " +
            "a.action = COALESCE(:action, a.action) AND " +
            "a.username = COALESCE(:username, a.username) AND " +
            "a.timestamp >= COALESCE(:from, a.timestamp) AND " +
            "a.timestamp <= COALESCE(:to, a.timestamp) " +
            "ORDER BY a.timestamp DESC")
    Page<AuditLog> findByFilters(
            @Param("entityType") String entityType,
            @Param("action") String action,
            @Param("username") String username,
            @Param("from") LocalDateTime from,
            @Param("to") LocalDateTime to,
            Pageable pageable);

    long countByEntityType(String entityType);

    long countByAction(String action);
}
