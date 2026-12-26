// Mapper converting Notification entities to NotificationResponse DTOs.
package org.hcl.backend.mapper;

import org.hcl.backend.dto.NotificationResponse;
import org.hcl.backend.entity.Notification;
import org.springframework.stereotype.Component;

@Component
public class NotificationMapper {
    public NotificationResponse toResponse(Notification notification) {
        return new NotificationResponse(
                notification.getId(),
                notification.getType(),
                notification.getMessage(),
                notification.getApplicationId(),
                notification.isRead(),
                notification.getCreatedAt()
        );
    }
}
