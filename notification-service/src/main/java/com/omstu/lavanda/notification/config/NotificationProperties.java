package com.omstu.lavanda.notification.config;

import lombok.Data;
import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.context.annotation.Configuration;

/**
 * Настройки по умолчанию для демо-режима: куда отправлять сообщения, когда
 * контакт клиента/сотрудника не известен. В продакшене они будут получаться
 * из customer-service / employee-service по ID.
 */
@Configuration
@ConfigurationProperties(prefix = "app.notification")
@Data
public class NotificationProperties {

    private DefaultRecipients defaultRecipients = new DefaultRecipients();

    @Data
    public static class DefaultRecipients {
        /** Email клиента по умолчанию (демо / fallback). */
        private String customerEmail;
        /** Telegram chat_id клиента по умолчанию. */
        private String customerTelegramChatId;
        /** Telegram chat_id оператора/флориста (задачи, алерты). */
        private String staffTelegramChatId;
        /** SMS-номер клиента (для демо). */
        private String customerPhone;
    }
}
