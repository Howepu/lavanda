package com.omstu.lavanda.notification.controller;

import com.omstu.lavanda.notification.dto.NotificationDto;
import com.omstu.lavanda.notification.model.NotificationChannel;
import com.omstu.lavanda.notification.model.NotificationStatus;
import com.omstu.lavanda.notification.repository.NotificationRepository;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.Parameter;
import io.swagger.v3.oas.annotations.tags.Tag;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/notifications")
@RequiredArgsConstructor
@Tag(name = "Notifications", description = "API for viewing and managing notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;

    @GetMapping
    @Operation(summary = "Get notifications with pagination and filters")
    public ResponseEntity<Page<NotificationDto>> getNotifications(
            @Parameter(description = "Page number, 0-based") @RequestParam(defaultValue = "0") int page,
            @Parameter(description = "Page size") @RequestParam(defaultValue = "20") int size,
            @Parameter(description = "Filter by channel") @RequestParam(required = false) NotificationChannel channel,
            @Parameter(description = "Filter by status") @RequestParam(required = false) NotificationStatus status
    ) {
        Sort sort = Sort.by(Sort.Direction.DESC, "createdAt");
        Pageable pageable = PageRequest.of(page, size, sort);
        
        Page<NotificationDto> result;
        if (channel != null && status != null) {
            result = notificationRepository.findByChannelAndStatus(channel, status, pageable)
                    .map(NotificationDto::from);
        } else if (channel != null) {
            result = notificationRepository.findByChannel(channel, pageable)
                    .map(NotificationDto::from);
        } else if (status != null) {
            result = notificationRepository.findByStatus(status, pageable)
                    .map(NotificationDto::from);
        } else {
            result = notificationRepository.findAll(pageable)
                    .map(NotificationDto::from);
        }
        
        return ResponseEntity.ok(result);
    }

    @GetMapping("/{id}")
    @Operation(summary = "Get notification by ID")
    public ResponseEntity<NotificationDto> getNotification(@PathVariable Long id) {
        return notificationRepository.findById(id)
                .map(NotificationDto::from)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/event/{eventId}")
    @Operation(summary = "Get notifications by event ID")
    public ResponseEntity<List<NotificationDto>> getNotificationsByEvent(@PathVariable String eventId) {
        List<NotificationDto> notifications = notificationRepository.findByEventId(eventId)
                .stream()
                .map(NotificationDto::from)
                .toList();
        return ResponseEntity.ok(notifications);
    }
}
