package com.omstu.lavanda.notification.service;

import com.omstu.lavanda.notification.model.NotificationChannel;
import lombok.Builder;
import lombok.Data;

import java.util.Map;

/**
 * Команда на отправку одного уведомления. Формируется слушателями Kafka /
 * REST-контроллером и передаётся в {@link NotificationService}.
 */
@Data
@Builder
public class NotificationRequest {

    /** Код шаблона (см. {@link com.omstu.lavanda.notification.template.TemplateRegistry}). */
    private String templateCode;

    /** Канал доставки. */
    private NotificationChannel channel;

    /** Получатель: email, chat_id или номер телефона. */
    private String recipient;

    /** Идентификатор исходного события (для идемпотентности). Если null — дубли возможны. */
    private String eventId;

    /** Данные для подстановки в шаблон. */
    private Map<String, Object> model;
}
