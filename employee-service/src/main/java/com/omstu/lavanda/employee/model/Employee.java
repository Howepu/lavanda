package com.omstu.lavanda.employee.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

/**
 * Сущность сотрудника в цветочной мастерской LAVANDA
 */
@Entity
@Table(name = "employees")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Employee {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /**
     * Полное имя сотрудника
     */
    @Column(name = "full_name", nullable = false)
    private String fullName;

    /**
     * Должность сотрудника
     */
    @Column(name = "position", nullable = false)
    private String position;

    /**
     * Отдел
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "department", nullable = false)
    private Department department;

    /**
     * Email сотрудника
     */
    @Column(name = "email", unique = true)
    private String email;

    /**
     * Телефон сотрудника
     */
    @Column(name = "phone")
    private String phone;

    /**
     * Зарплата
     */
    @Column(name = "salary", precision = 10, scale = 2)
    private BigDecimal salary;

    /**
     * Статус сотрудника
     */
    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    @Builder.Default
    private EmployeeStatus status = EmployeeStatus.ACTIVE;

    /**
     * Дата начала работы
     */
    @Column(name = "hire_date", nullable = false)
    private LocalDate hireDate;

    /**
     * Дата увольнения
     */
    @Column(name = "termination_date")
    private LocalDate terminationDate;

    /**
     * URL аватара сотрудника
     */
    @Column(name = "avatar_url")
    private String avatarUrl;

    /**
     * Дополнительные заметки
     */
    @Column(name = "notes", columnDefinition = "TEXT")
    private String notes;

    /**
     * Дата создания записи
     */
    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    /**
     * Дата последнего обновления
     */
    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;
}
