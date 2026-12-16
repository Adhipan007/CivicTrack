package com.civictrack.controller;

import com.civictrack.document.Notification;
import com.civictrack.document.User;
import com.civictrack.dto.ApiResponse;
import com.civictrack.exception.ResourceNotFoundException;
import com.civictrack.exception.UnauthorizedAccessException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.NotificationRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.Map;

@RestController
@RequestMapping("/api/notifications")
public class NotificationController {

    private final NotificationRepository notificationRepository;
    private final CivicMapper mapper;

    public NotificationController(NotificationRepository notificationRepository, CivicMapper mapper) {
        this.notificationRepository = notificationRepository;
        this.mapper = mapper;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<Map<String, Object>>> list(@AuthenticationPrincipal User caller) {
        var list = notificationRepository.findByUserIdOrderByCreatedAtDesc(caller.getId())
                .stream().map(mapper::toNotificationDto).toList();
        long unread = notificationRepository.countByUserIdAndIsReadFalse(caller.getId());
        return ResponseEntity.ok(ApiResponse.ok(Map.of("notifications", list, "unreadCount", unread)));
    }

    @PutMapping("/read-all")
    public ResponseEntity<ApiResponse<Void>> markAllRead(@AuthenticationPrincipal User caller) {
        var unread = notificationRepository.findByUserIdOrderByCreatedAtDesc(caller.getId())
                .stream()
                .filter(n -> !n.isRead())
                .toList();
        unread.forEach(n -> n.setRead(true));
        notificationRepository.saveAll(unread);
        return ResponseEntity.ok(ApiResponse.ok("All notifications marked as read.", null));
    }

    @PutMapping("/{id}/read")
    public ResponseEntity<ApiResponse<Object>> markRead(@PathVariable String id, @AuthenticationPrincipal User caller) {
        Notification n = notificationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found."));
        if (!n.getUserId().equals(caller.getId())) {
            throw new UnauthorizedAccessException("Access denied.");
        }
        n.setRead(true);
        return ResponseEntity.ok(ApiResponse.ok(mapper.toNotificationDto(notificationRepository.save(n))));
    }
}
