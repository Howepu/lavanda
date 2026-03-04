package com.omstu.lavanda.order.model;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.LocalDateTime;

/**
 * Сущность настроек приложения (key-value с категорией).
 *
 * <p>Замена localStorage — настройки хранятся в БД и доступны всем пользователям.
 * Группируются по категории (general, notifications, security, appearance).</p>
 */
@Entity
@Table(name = "app_settings", uniqueConstraints = {
        @UniqueConstraint(columnNames = {"setting_key"})
})
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AppSetting {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    /** Ключ настройки (уникальный) */
    @Column(name = "setting_key", nullable = false, length = 100)
    private String key;

    /** Значение настройки (JSON или строка) */
    @Column(name = "setting_value", columnDefinition = "TEXT")
    private String value;

    /** Категория: general, notifications, security, appearance */
    @Column(name = "category", length = 50, nullable = false)
    private String category;

    /** Описание настройки */
    @Column(name = "description", length = 255)
    private String description;

    /** Тип значения: string, boolean, number, json */
    @Column(name = "value_type", length = 20, nullable = false)
    @Builder.Default
    private String valueType = "string";

    @CreationTimestamp
    @Column(name = "created_at", updatable = false)
    private LocalDateTime createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at")
    private LocalDateTime updatedAt;
}
