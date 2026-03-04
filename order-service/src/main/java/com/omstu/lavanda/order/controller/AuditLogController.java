package com.omstu.lavanda.order.controller;

import com.omstu.lavanda.order.dto.AuditLogDto;
import com.omstu.lavanda.order.model.AuditLog;
import com.omstu.lavanda.order.repository.AuditLogRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.Map;

/**
 * REST-контроллер для просмотра аудит-логов.
 *
 * <p>Эндпоинты:</p>
 * <ul>
 *   <li>GET /api/audit          — Все логи (пагинация + фильтры)</li>
 *   <li>GET /api/audit/{id}     — Один лог по ID</li>
 *   <li>GET /api/audit/stats    — Статистика по аудит-логам</li>
 * </ul>
 */
@RestController
@RequestMapping("/api/audit")
@RequiredArgsConstructor
@Tag(name = "Аудит-логирование", description = "Журнал всех действий системы (Spring AOP)")
public class AuditLogController {

    private final AuditLogRepository auditLogRepository;

    @GetMapping
    @Operation(summary = "Получить аудит-логи", description = "Фильтрация по entityType, action, username, дате")
    public ResponseEntity<Page<AuditLogDto>> getAuditLogs(
            @RequestParam(required = false) String entityType,
            @RequestParam(required = false) String action,
            @RequestParam(required = false) String username,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime from,
            @RequestParam(required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE_TIME) LocalDateTime to,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        Pageable pageable = PageRequest.of(page, size, Sort.by("timestamp").descending());

        Page<AuditLog> result = auditLogRepository.findByFilters(
                entityType, action, username, from, to, pageable
        );

        Page<AuditLogDto> dtos = result.map(this::toDto);
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Получить аудит-лог по ID")
    public ResponseEntity<AuditLogDto> getAuditLogById(@PathVariable Long id) {
        return auditLogRepository.findById(id)
                .map(this::toDto)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/stats")
    @Operation(summary = "Статистика аудит-логов")
    public ResponseEntity<Map<String, Object>> getStats() {
        long total = auditLogRepository.count();
        long creates = auditLogRepository.countByAction("CREATE");
        long updates = auditLogRepository.countByAction("UPDATE");
        long deletes = auditLogRepository.countByAction("DELETE");
        long statusChanges = auditLogRepository.countByAction("STATUS_CHANGE");

        long orders = auditLogRepository.countByEntityType("ORDER");
        long products = auditLogRepository.countByEntityType("PRODUCT");

        return ResponseEntity.ok(Map.of(
                "total", total,
                "byAction", Map.of(
                        "CREATE", creates,
                        "UPDATE", updates,
                        "DELETE", deletes,
                        "STATUS_CHANGE", statusChanges
                ),
                "byEntity", Map.of(
                        "ORDER", orders,
                        "PRODUCT", products
                )
        ));
    }

    private AuditLogDto toDto(AuditLog entity) {
        return AuditLogDto.builder()
                .id(entity.getId())
                .entityType(entity.getEntityType())
                .entityId(entity.getEntityId())
                .action(entity.getAction())
                .previousValue(entity.getPreviousValue())
                .newValue(entity.getNewValue())
                .description(entity.getDescription())
                .userId(entity.getUserId())
                .username(entity.getUsername())
                .ipAddress(entity.getIpAddress())
                .serviceName(entity.getServiceName())
                .timestamp(entity.getTimestamp())
                .build();
    }
}
