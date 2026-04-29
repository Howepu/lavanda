package com.omstu.lavanda.notification.channel;

import com.omstu.lavanda.notification.model.Notification;
import com.omstu.lavanda.notification.model.NotificationChannel;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;

/**
 * SMS-канал в виде заглушки: сообщение логируется и сохраняется в БД,
 * но реально никуда не уходит. Достаточно для защиты в ВКР (адаптер по контракту
 * готов), для продакшена — заменяется реализацией с интеграцией в Twilio / SMPP.
 */
@Slf4j
@Component
public class SmsMockNotificationChannel implements NotificationChannelHandler {

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.SMS;
    }

    @Override
    public void send(Notification notification) {
        log.info("[SMS-MOCK] To={}, Text={}",
                notification.getRecipient(),
                notification.getBody().replaceAll("\\s+", " "));
    }
}
