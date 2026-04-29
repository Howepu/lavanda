package com.omstu.lavanda.notification.dto;

import com.omstu.lavanda.notification.model.Notification;
import com.omstu.lavanda.notification.model.NotificationChannel;
import com.omstu.lavanda.notification.model.NotificationStatus;
import lombok.Builder;
import lombok.Data;

import java.time.LocalDateTime;

@Data
@Builder
public class NotificationDto {
    private Long id;
    private String eventId;
    private String templateCode;
    private NotificationChannel channel;
    private NotificationStatus status;
    private String recipient;
    private String subject;
    private String body;
    private Integer attempts;
    private String lastError;
    private LocalDateTime createdAt;
    private LocalDateTime sentAt;

    public static NotificationDto from(Notification n) {
        return NotificationDto.builder()
                .id(n.getId())
                .eventId(n.getEventId())
                .templateCode(n.getTemplateCode())
                .channel(n.getChannel())
                .status(n.getStatus())
                .recipient(n.getRecipient())
                .subject(n.getSubject())
                .body(n.getBody())
                .attempts(n.getAttempts())
                .lastError(n.getLastError())
                .createdAt(n.getCreatedAt())
                .sentAt(n.getSentAt())
                .build();
    }
}
