package com.omstu.lavanda.notification.channel;

import com.omstu.lavanda.notification.model.Notification;
import com.omstu.lavanda.notification.model.NotificationChannel;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;

/**
 * Email-канал через Spring Mail. Использует JavaMailSender, сконфигурированный
 * из {@code spring.mail.*}. Для демо удобен Mailtrap (inbound SMTP без отправки
 * писем в интернет — сообщения видны в веб-UI Mailtrap).
 *
 * <p>Если {@code spring.mail.host} не задан, Spring Boot не создаст
 * {@link JavaMailSender} — в этом случае канал работает как mock (лог-заглушка),
 * чтобы сервис всё равно поднимался в деморежиме без SMTP.</p>
 */
@Slf4j
@Component
public class EmailNotificationChannel implements NotificationChannelHandler {

    private final JavaMailSender mailSender;
    private final String from;

    public EmailNotificationChannel(
            org.springframework.beans.factory.ObjectProvider<JavaMailSender> mailSenderProvider,
            @Value("${lavanda.notifications.email.from:noreply@lavanda.local}") String from
    ) {
        this.mailSender = mailSenderProvider.getIfAvailable();
        this.from = from;
    }

    @Override
    public NotificationChannel channel() {
        return NotificationChannel.EMAIL;
    }

    @Override
    public void send(Notification notification) throws NotificationDeliveryException {
        if (mailSender == null) {
            log.warn("[EMAIL-MOCK] SMTP не сконфигурирован. To={}, Subject={}, Body={}",
                    notification.getRecipient(), notification.getSubject(), notification.getBody());
            return;
        }
        try {
            SimpleMailMessage msg = new SimpleMailMessage();
            msg.setFrom(from);
            msg.setTo(notification.getRecipient());
            msg.setSubject(notification.getSubject() != null ? notification.getSubject() : "Уведомление LAVANDA");
            msg.setText(notification.getBody());
            mailSender.send(msg);
            log.info("Email отправлен: id={}, to={}", notification.getId(), notification.getRecipient());
        } catch (Exception e) {
            throw new NotificationDeliveryException("Failed to send email: " + e.getMessage(), e);
        }
    }
}
