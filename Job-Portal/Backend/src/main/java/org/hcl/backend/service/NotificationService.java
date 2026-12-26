// Service interface for managing user notifications.
package org.hcl.backend.service;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.NotificationResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.entity.Notification;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.NotificationType;
import org.springframework.data.domain.Pageable;

public interface NotificationService {
    PageResponse<NotificationResponse> getMyNotifications(String email, Pageable pageable);

    long getUnreadCount(String email);

    NotificationResponse markAsRead(String email, Long notificationId);

    MessageResponse markAllAsRead(String email);

    Notification create(User recipient, NotificationType type, String message, Long applicationId);
}
