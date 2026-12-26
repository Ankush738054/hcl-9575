// Response DTO representing a single user notification.
package org.hcl.backend.dto;

import org.hcl.backend.enums.NotificationType;

import java.time.LocalDateTime;

public record NotificationResponse(
        Long id,
        NotificationType type,
        String message,
        Long applicationId,
        boolean read,
        LocalDateTime createdAt
) {
}
