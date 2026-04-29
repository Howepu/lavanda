package com.omstu.lavanda.notification.channel;

import com.omstu.lavanda.notification.model.Notification;
import com.omstu.lavanda.notification.model.NotificationChannel;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpEntity;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClientException;
import org.springframework.web.client.RestTemplate;

import java.util.Map;

/**
 * Telegram-канал через Bot API (sendMessage). Токен создаётся через @BotFather,
 * chat_id получателя приходит в поле {@code recipient} уведомления.
 *
 * <p>Если {@code lavanda.notifications.telegram.bot-token} не задан, канал
 * работает как mock (лог). Это безопасный дефолт для локальной разработки.</p>
 */
@Slf4j
@Component
public class TelegramNotificationChannel implements NotificationChannelHandler {

    private final RestTemplate restTemplate = new RestTemplate();
    private final String botToken;
    private final String apiBaseUrl;

    public TelegramNotificationChannel(
            @Value("${lavanda.notifications.telegram.bot-token:}") String botToken,
            @Value("${lavanda.notifications.telegram.api-base-url:https://api.telegram.org}") String apiBaseUrl
    ) {
        this.botToken = botToken;
        this.apiBaseUrl = apiBaseUrl;
    }

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.TELEGRAM;
    }

    @Override
    public void send(Notification notification) throws NotificationDeliveryException {
        if (botToken == null || botToken.isBlank()) {
            log.warn("[TELEGRAM-MOCK] bot-token не задан. To={}, Body={}",
                    notification.getRecipient(), notification.getBody());
            return;
        }
        String url = apiBaseUrl + "/bot" + botToken + "/sendMessage";
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_JSON);
        Map<String, Object> payload = Map.of(
                "chat_id", notification.getRecipient(),
                "text", formatBody(notification),
                "parse_mode", "HTML",
                "disable_web_page_preview", true
        );
        try {
            restTemplate.postForEntity(url, new HttpEntity<>(payload, headers), String.class);
            log.info("Telegram-сообщение отправлено: id={}, chat_id={}",
                    notification.getId(), notification.getRecipient());
        } catch (RestClientException e) {
            throw new NotificationDeliveryException("Telegram API error: " + e.getMessage(), e);
        }
    }

    private String formatBody(Notification n) {
        if (n.getSubject() == null || n.getSubject().isBlank()) return n.getBody();
        return "<b>" + n.getSubject() + "</b>\n\n" + n.getBody();
    }
}
