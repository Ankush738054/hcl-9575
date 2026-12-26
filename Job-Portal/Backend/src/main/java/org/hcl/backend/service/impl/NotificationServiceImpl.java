// Implementation of NotificationService for listing, reading, and creating notifications.
package org.hcl.backend.service.impl;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.NotificationResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.entity.Notification;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.NotificationType;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.NotificationMapper;
import org.hcl.backend.repository.NotificationRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.NotificationService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class NotificationServiceImpl implements NotificationService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt");

    private final NotificationRepository notificationRepository;
    private final UserRepository userRepository;
    private final NotificationMapper notificationMapper;

    public NotificationServiceImpl(NotificationRepository notificationRepository,
                                   UserRepository userRepository,
                                   NotificationMapper notificationMapper) {
        this.notificationRepository = notificationRepository;
        this.userRepository = userRepository;
        this.notificationMapper = notificationMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<NotificationResponse> getMyNotifications(String email, Pageable pageable) {
        validateSort(pageable);
        User user = findUserByEmail(email);
        Page<Notification> notifications = notificationRepository.findByRecipientId(user.getId(), pageable);
        return PageResponse.from(notifications.map(notificationMapper::toResponse));
    }

    @Override
    @Transactional(readOnly = true)
    public long getUnreadCount(String email) {
        User user = findUserByEmail(email);
        return notificationRepository.countByRecipientIdAndReadFalse(user.getId());
    }

    @Override
    @Transactional
    public NotificationResponse markAsRead(String email, Long notificationId) {
        User user = findUserByEmail(email);
        Notification notification = notificationRepository.findByIdAndRecipientId(notificationId, user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Notification not found"));
        if (!notification.isRead()) {
            notification.setRead(true);
            notification = notificationRepository.save(notification);
        }
        return notificationMapper.toResponse(notification);
    }

    @Override
    @Transactional
    public MessageResponse markAllAsRead(String email) {
        User user = findUserByEmail(email);
        notificationRepository.markAllReadByRecipientId(user.getId());
        return new MessageResponse("All notifications marked as read.");
    }

    @Override
    @Transactional
    public Notification create(User recipient, NotificationType type, String message, Long applicationId) {
        Notification notification = new Notification();
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setMessage(message);
        notification.setApplicationId(applicationId);
        notification.setRead(false);
        return notificationRepository.save(notification);
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    private void validateSort(Pageable pageable) {
        for (Sort.Order order : pageable.getSort()) {
            if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())) {
                throw new BadRequestException("Invalid sort field: " + order.getProperty());
            }
        }
    }
}
