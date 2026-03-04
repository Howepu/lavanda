package com.omstu.lavanda.order.audit;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.omstu.lavanda.order.model.AuditLog;
import com.omstu.lavanda.order.repository.AuditLogRepository;
import jakarta.servlet.http.HttpServletRequest;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.aspectj.lang.ProceedingJoinPoint;
import org.aspectj.lang.annotation.Around;
import org.aspectj.lang.annotation.Aspect;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.stereotype.Component;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.context.request.ServletRequestAttributes;

/**
 * AOP-аспект для автоматического аудит-логирования.
 *
 * <p>Перехватывает методы, помеченные {@link Auditable}, и записывает в таблицу audit_log:
 * <ul>
 *   <li>Действие (CREATE/UPDATE/DELETE/STATUS_CHANGE)</li>
 *   <li>Тип и ID сущности</li>
 *   <li>Результат выполнения (JSON)</li>
 *   <li>Пользователя из JWT SecurityContext</li>
 *   <li>IP-адрес клиента</li>
 * </ul>
 *
 * <p>Не блокирует бизнес-логику — ошибки логирования поглощаются.</p>
 */
@Slf4j
@Aspect
@Component
@RequiredArgsConstructor
public class AuditAspect {

    private final AuditLogRepository auditLogRepository;
    private final ObjectMapper objectMapper;

    @Around("@annotation(auditable)")
    public Object audit(ProceedingJoinPoint joinPoint, Auditable auditable) throws Throwable {
        // Выполняем метод
        Object result = joinPoint.proceed();

        try {
            // Извлекаем данные пользователя из SecurityContext
            String username = "system";
            Long userId = null;
            Authentication auth = SecurityContextHolder.getContext().getAuthentication();
            if (auth != null && auth.isAuthenticated() && !"anonymousUser".equals(auth.getPrincipal())) {
                username = auth.getName();
                // Если principal содержит ID — извлекаем
                Object principal = auth.getPrincipal();
                if (principal instanceof String) {
                    try {
                        userId = Long.parseLong((String) principal);
                    } catch (NumberFormatException ignored) {}
                }
            }

            // Извлекаем IP из запроса
            String ipAddress = null;
            try {
                ServletRequestAttributes attrs =
                        (ServletRequestAttributes) RequestContextHolder.getRequestAttributes();
                if (attrs != null) {
                    HttpServletRequest request = attrs.getRequest();
                    ipAddress = request.getHeader("X-Forwarded-For");
                    if (ipAddress == null || ipAddress.isEmpty()) {
                        ipAddress = request.getRemoteAddr();
                    }
                }
            } catch (Exception ignored) {}

            // Формируем entityId из результата
            String entityId = extractEntityId(result);

            // Сериализуем результат в JSON (ограничиваем длину)
            String newValue = null;
            try {
                String json = objectMapper.writeValueAsString(result);
                newValue = json.length() > 5000 ? json.substring(0, 5000) + "..." : json;
            } catch (Exception ignored) {}

            // Описание действия
            String description = String.format("%s %s", auditable.action(), auditable.entityType());

            AuditLog auditLog = AuditLog.builder()
                    .entityType(auditable.entityType())
                    .entityId(entityId)
                    .action(auditable.action())
                    .newValue(newValue)
                    .description(description)
                    .userId(userId)
                    .username(username)
                    .ipAddress(ipAddress)
                    .serviceName("order-service")
                    .build();

            auditLogRepository.save(auditLog);
            log.debug("Audit: {} {} [entity={}] by {}", auditable.action(), auditable.entityType(), entityId, username);

        } catch (Exception e) {
            // Аудит-логирование не должно ломать бизнес-логику
            log.warn("Ошибка аудит-логирования: {}", e.getMessage());
        }

        return result;
    }

    /**
     * Извлекает ID из результата метода (DTO с полем id / Long / String).
     */
    private String extractEntityId(Object result) {
        if (result == null) return "unknown";
        
        try {
            // Пробуем получить поле "id" через рефлексию
            var idField = result.getClass().getDeclaredField("id");
            idField.setAccessible(true);
            Object idValue = idField.get(result);
            return idValue != null ? idValue.toString() : "unknown";
        } catch (NoSuchFieldException e) {
            // Пробуем метод getId()
            try {
                var method = result.getClass().getMethod("getId");
                Object idValue = method.invoke(result);
                return idValue != null ? idValue.toString() : "unknown";
            } catch (Exception ignored) {}
        } catch (Exception ignored) {}

        // Для примитивных типов
        if (result instanceof Number || result instanceof String) {
            return result.toString();
        }
        if (result instanceof Boolean) {
            return result.toString();
        }

        return "unknown";
    }
}
