package com.omstu.lavanda.order.dto;

import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;

import java.time.LocalDateTime;

/**
 * DTO для аудит-лога (ответ API).
 */
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class AuditLogDto {

    private Long id;
    private String entityType;
    private String entityId;
    private String action;
    private String previousValue;
    private String newValue;
    private String description;
    private Long userId;
    private String username;
    private String ipAddress;
    private String serviceName;
    private LocalDateTime timestamp;
}
