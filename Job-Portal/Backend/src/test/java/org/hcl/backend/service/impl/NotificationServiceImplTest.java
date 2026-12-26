// Unit tests for NotificationServiceImpl using Mockito.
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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class NotificationServiceImplTest {

    @Mock
    private NotificationRepository notificationRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private NotificationMapper notificationMapper;

    @InjectMocks
    private NotificationServiceImpl notificationService;

    private User buildUser(Long id, String email) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        return user;
    }

    private Notification buildNotification(Long id, User recipient, NotificationType type, boolean read) {
        Notification notification = new Notification();
        ReflectionTestUtils.setField(notification, "id", id);
        notification.setRecipient(recipient);
        notification.setType(type);
        notification.setMessage("Test message");
        notification.setApplicationId(42L);
        notification.setRead(read);
        return notification;
    }

    @Test
    void getMyNotifications_whenValidSort_returnsPagedResponses() {
        User user = buildUser(10L, "alice@example.com");
        Notification notification = buildNotification(1L, user, NotificationType.APPLICATION_RECEIVED, false);
        NotificationResponse mapped = new NotificationResponse(
                1L, NotificationType.APPLICATION_RECEIVED, "Test message", 42L, false, LocalDateTime.now());
        Pageable pageable = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<Notification> page = new PageImpl<>(List.of(notification), pageable, 1);

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.findByRecipientId(10L, pageable)).thenReturn(page);
        when(notificationMapper.toResponse(notification)).thenReturn(mapped);

        PageResponse<NotificationResponse> result = notificationService.getMyNotifications("alice@example.com", pageable);

        assertThat(result.content()).containsExactly(mapped);
        assertThat(result.totalElements()).isEqualTo(1);
    }

    @Test
    void getMyNotifications_whenInvalidSortField_throwsBadRequest() {
        Pageable pageable = PageRequest.of(0, 10, Sort.by("message"));

        assertThatThrownBy(() -> notificationService.getMyNotifications("alice@example.com", pageable))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid sort field: message");
        verify(notificationRepository, never()).findByRecipientId(any(), any());
    }

    @Test
    void getUnreadCount_returnsRepositoryCount() {
        User user = buildUser(10L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.countByRecipientIdAndReadFalse(10L)).thenReturn(3L);

        long count = notificationService.getUnreadCount("alice@example.com");

        assertThat(count).isEqualTo(3L);
    }

    @Test
    void markAsRead_whenOwnerAndUnread_setsReadAndSaves() {
        User user = buildUser(10L, "alice@example.com");
        Notification notification = buildNotification(5L, user, NotificationType.APPLICATION_STATUS_CHANGED, false);
        NotificationResponse mapped = new NotificationResponse(
                5L, NotificationType.APPLICATION_STATUS_CHANGED, "Test message", 42L, true, LocalDateTime.now());

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndRecipientId(5L, 10L)).thenReturn(Optional.of(notification));
        when(notificationRepository.save(notification)).thenReturn(notification);
        when(notificationMapper.toResponse(notification)).thenReturn(mapped);

        NotificationResponse result = notificationService.markAsRead("alice@example.com", 5L);

        assertThat(result).isEqualTo(mapped);
        assertThat(notification.isRead()).isTrue();
        verify(notificationRepository).save(notification);
    }

    @Test
    void markAsRead_whenAlreadyRead_returnsWithoutResaving() {
        User user = buildUser(10L, "alice@example.com");
        Notification notification = buildNotification(5L, user, NotificationType.APPLICATION_STATUS_CHANGED, true);
        NotificationResponse mapped = new NotificationResponse(
                5L, NotificationType.APPLICATION_STATUS_CHANGED, "Test message", 42L, true, LocalDateTime.now());

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndRecipientId(5L, 10L)).thenReturn(Optional.of(notification));
        when(notificationMapper.toResponse(notification)).thenReturn(mapped);

        NotificationResponse result = notificationService.markAsRead("alice@example.com", 5L);

        assertThat(result).isEqualTo(mapped);
        verify(notificationRepository, never()).save(any());
    }

    @Test
    void markAsRead_whenMissingOrOwnedByAnotherUser_throwsNotFound() {
        User user = buildUser(10L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.findByIdAndRecipientId(99L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> notificationService.markAsRead("alice@example.com", 99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Notification not found");
    }

    @Test
    void markAllAsRead_callsRepositoryBulkUpdateAndReturnsMessage() {
        User user = buildUser(10L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(notificationRepository.markAllReadByRecipientId(10L)).thenReturn(2);

        MessageResponse response = notificationService.markAllAsRead("alice@example.com");

        assertThat(response.message()).isEqualTo("All notifications marked as read.");
        verify(notificationRepository).markAllReadByRecipientId(10L);
    }

    @Test
    void create_savesUnreadNotificationWithGivenFields() {
        User recipient = buildUser(10L, "alice@example.com");
        when(notificationRepository.save(any(Notification.class))).thenAnswer(inv -> inv.getArgument(0));

        Notification created = notificationService.create(
                recipient, NotificationType.APPLICATION_WITHDRAWN, "Candidate withdrew", 77L);

        ArgumentCaptor<Notification> captor = ArgumentCaptor.forClass(Notification.class);
        verify(notificationRepository).save(captor.capture());
        assertThat(created).isSameAs(captor.getValue());
        assertThat(created.getRecipient()).isSameAs(recipient);
        assertThat(created.getType()).isEqualTo(NotificationType.APPLICATION_WITHDRAWN);
        assertThat(created.getMessage()).isEqualTo("Candidate withdrew");
        assertThat(created.getApplicationId()).isEqualTo(77L);
        assertThat(created.isRead()).isFalse();
    }
}
