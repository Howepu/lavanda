package com.omstu.lavanda.notification.service;

import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.omstu.lavanda.notification.channel.NotificationChannelHandler;
import com.omstu.lavanda.notification.channel.NotificationDeliveryException;
import com.omstu.lavanda.notification.model.Notification;
import com.omstu.lavanda.notification.model.NotificationChannel;
import com.omstu.lavanda.notification.model.NotificationStatus;
import com.omstu.lavanda.notification.repository.NotificationRepository;
import com.omstu.lavanda.notification.template.NotificationTemplate;
import com.omstu.lavanda.notification.template.TemplateRegistry;
import com.omstu.lavanda.notification.template.TemplateRenderer;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

/**
 * Ядро: рендерит шаблон, сохраняет запись в БД, отдаёт подходящему
 * {@link NotificationChannelHandler}, обновляет статус.
 */
@Slf4j
@Service
public class NotificationService {

    private final NotificationRepository repository;
    private final TemplateRegistry templates;
    private final TemplateRenderer renderer;
    private final ObjectMapper objectMapper;
    private final Map<NotificationChannel, NotificationChannelHandler> handlers;

    public NotificationService(
            NotificationRepository repository,
            TemplateRegistry templates,
            TemplateRenderer renderer,
            ObjectMapper objectMapper,
            List<NotificationChannelHandler> handlerList
    ) {
        this.repository = repository;
        this.templates = templates;
        this.renderer = renderer;
        this.objectMapper = objectMapper;
        this.handlers = new EnumMap<>(NotificationChannel.class);
        for (NotificationChannelHandler h : handlerList) {
            this.handlers.put(h.channel(), h);
        }
    }

    /**
     * Обработать один запрос: сохранить, отправить, обновить статус.
     * Идемпотентно по {@code eventId}: повторный вызов с тем же ID возвращает существующую запись.
     */
    @Transactional
    public Notification enqueueAndSend(NotificationRequest req) {
        if (req.getEventId() != null) {
            Optional<Notification> existing = repository.findByEventId(req.getEventId());
            if (existing.isPresent()) {
                log.debug("Дубликат события {}: skip", req.getEventId());
                return existing.get();
            }
        }

        NotificationTemplate template = templates.find(req.getTemplateCode())
                .orElseThrow(() -> new IllegalArgumentException(
                        "Unknown template code: " + req.getTemplateCode()));

        Notification notification = Notification.builder()
                .eventId(req.getEventId())
                .templateCode(template.code())
                .channel(req.getChannel())
                .recipient(req.getRecipient())
                .subject(renderer.render(template.subject(), req.getModel()))
                .body(renderer.render(template.body(), req.getModel()))
                .payloadJson(safeWriteJson(req.getModel()))
                .status(NotificationStatus.PENDING)
                .attempts(0)
                .build();
        notification = repository.save(notification);

        deliver(notification);
        return repository.save(notification);
    }

    /**
     * Ручной повтор отправки.
     */
    @Transactional
    public Notification retry(Long id) {
        Notification n = repository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Notification not found: " + id));
        deliver(n);
        return repository.save(n);
    }

    private void deliver(Notification notification) {
        NotificationChannelHandler handler = handlers.get(notification.getChannel());
        notification.setAttempts(notification.getAttempts() + 1);
        if (handler == null) {
            notification.setStatus(NotificationStatus.FAILED);
            notification.setLastError("No handler registered for channel " + notification.getChannel());
            return;
        }
        try {
            handler.send(notification);
            notification.setStatus(NotificationStatus.SENT);
            notification.setSentAt(LocalDateTime.now());
            notification.setLastError(null);
        } catch (NotificationDeliveryException e) {
            log.warn("Не удалось отправить уведомление id={} через {}: {}",
                    notification.getId(), notification.getChannel(), e.getMessage());
            notification.setStatus(NotificationStatus.FAILED);
            notification.setLastError(e.getMessage());
        }
    }

    private String safeWriteJson(Map<String, Object> model) {
        if (model == null) return null;
        try {
            return objectMapper.writeValueAsString(model);
        } catch (JsonProcessingException e) {
            return null;
        }
    }
}
