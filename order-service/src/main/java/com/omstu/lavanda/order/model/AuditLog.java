package com.omstu.lavanda.order.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;

import java.time.LocalDateTime;

/**
 * Сущность аудит-лога для отслеживания всех значимых действий в системе.
 *
 * <p>Автоматически создаётся через Spring AOP при вызове методов,
 * помеченных аннотацией {@link com.omstu.lavanda.order.audit.Auditable}.</p>
 *
 * <p>Хранит: тип сущности, ID сущности, действие (CREATE/UPDATE/DELETE/STATUS_CHANGE),
 * предыдущее и новое значения (JSON), информацию о пользователе.</p>
 */
@Entity
@Table(name = "audit_log", indexes = {
        @Index(name = "idx_audit_entity", columnList = "entity_type, entity_id"),
        @Index(name = "idx_audit_timestamp", columnList = "timestamp"),
        @Index(name = "idx_audit_user", columnList = "user_id"),
        @Index(name = "idx_audit_action", columnList = "action")
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLog {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Тип сущности (ORDER, PRODUCT, BOUQUET, EMPLOYEE, DISCOUNT) */
    @Column(name = "entity_type", nullable = false, length = 50)
    private String entityType;

    /** ID сущности */
    @Column(name = "entity_id", nullable = false)
    private String entityId;

    /** Действие (CREATE, UPDATE, DELETE, STATUS_CHANGE, LOGIN, LOGOUT) */
    @Column(name = "action", nullable = false, length = 50)
    private String action;

    /** Предыдущее значение (JSON) */
    @Column(name = "previous_value", columnDefinition = "TEXT")
    private String previousValue;

    /** Новое значение (JSON) */
    @Column(name = "new_value", columnDefinition = "TEXT")
    private String newValue;

    /** Описание изменения */
    @Column(name = "description", length = 500)
    private String description;

    /** ID пользователя, выполнившего действие */
    @Column(name = "user_id")
    private Long userId;

    /** Имя пользователя */
    @Column(name = "username", length = 100)
    private String username;

    /** IP-адрес клиента */
    @Column(name = "ip_address", length = 45)
    private String ipAddress;

    /** Название сервиса, в котором произошло действие */
    @Column(name = "service_name", length = 50)
    private String serviceName;

    /** Временная метка */
    @CreationTimestamp
    @Column(name = "timestamp", nullable = false, updatable = false)
    private LocalDateTime timestamp;
}
