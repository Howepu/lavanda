package com.omstu.lavanda.notification.channel;

import com.omstu.lavanda.notification.model.Notification;
import com.omstu.lavanda.notification.model.NotificationChannel;

/**
 * Адаптер к одному каналу доставки. Каждая реализация отвечает только за свой транспорт.
 */
public interface NotificationChannelHandler {

    /** Какой канал обрабатывает. */
    NotificationChannel channel();

    /**
     * Отправить уведомление. При ошибке — бросить {@link NotificationDeliveryException},
     * диспетчер сам переведёт запись в статус {@code FAILED} и сохранит сообщение.
     */
    void send(Notification notification) throws NotificationDeliveryException;
}
