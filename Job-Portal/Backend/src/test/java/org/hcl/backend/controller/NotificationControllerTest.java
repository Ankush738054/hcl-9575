// MockMvc tests for NotificationController including auth and error responses.
package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.NotificationResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.enums.NotificationType;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(NotificationController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class NotificationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private NotificationService notificationService;

    @MockitoBean
    private JwtUtil jwtUtil;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    private void mockUser(String token, String email, String role) {
        UserDetails details = User.withUsername(email)
                .password("hashed")
                .authorities("ROLE_" + role)
                .build();
        when(jwtUtil.isTokenValid(token)).thenReturn(true);
        when(jwtUtil.extractEmail(token)).thenReturn(email);
        when(customUserDetailsService.loadUserByUsername(email)).thenReturn(details);
    }

    @Test
    void getMyNotifications_whenAuthenticated_usesDefaultPaginationAndReturns200() throws Exception {
        mockUser("user-token", "user@example.com", "CANDIDATE");
        NotificationResponse item = new NotificationResponse(
                1L, NotificationType.APPLICATION_RECEIVED, "New application", 10L, false, LocalDateTime.now());
        PageResponse<NotificationResponse> page = new PageResponse<>(List.of(item), 0, 10, 1, 1, true);
        when(notificationService.getMyNotifications(eq("user@example.com"), any(Pageable.class))).thenReturn(page);

        mockMvc.perform(get("/api/v1/notifications")
                        .header("Authorization", "Bearer user-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].id").value(1))
                .andExpect(jsonPath("$.content[0].type").value("APPLICATION_RECEIVED"))
                .andExpect(jsonPath("$.content[0].message").value("New application"))
                .andExpect(jsonPath("$.content[0].applicationId").value(10))
                .andExpect(jsonPath("$.content[0].read").value(false));

        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        verify(notificationService).getMyNotifications(eq("user@example.com"), pageableCaptor.capture());
        Pageable captured = pageableCaptor.getValue();
        assertThat(captured.getPageSize()).isEqualTo(10);
        assertThat(captured.getSort().getOrderFor("createdAt")).isNotNull();
        assertThat(captured.getSort().getOrderFor("createdAt").getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    void getMyNotifications_whenInvalidSort_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        when(notificationService.getMyNotifications(eq("recruiter@example.com"), any(Pageable.class)))
                .thenThrow(new BadRequestException("Invalid sort field: message"));

        mockMvc.perform(get("/api/v1/notifications?sort=message,asc")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void getUnreadCount_whenAuthenticated_returnsCountObject() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");
        when(notificationService.getUnreadCount("admin@example.com")).thenReturn(5L);

        mockMvc.perform(get("/api/v1/notifications/unread-count")
                        .header("Authorization", "Bearer admin-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(5));
    }

    @Test
    void markAsRead_whenOwned_returns200() throws Exception {
        mockUser("user-token", "user@example.com", "CANDIDATE");
        NotificationResponse response = new NotificationResponse(
                7L, NotificationType.APPLICATION_STATUS_CHANGED, "Shortlisted", 12L, true, LocalDateTime.now());
        when(notificationService.markAsRead("user@example.com", 7L)).thenReturn(response);

        mockMvc.perform(patch("/api/v1/notifications/7/read")
                        .header("Authorization", "Bearer user-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(7))
                .andExpect(jsonPath("$.read").value(true));
    }

    @Test
    void markAsRead_whenNotOwnedOrMissing_returns404() throws Exception {
        mockUser("user-token", "user@example.com", "CANDIDATE");
        when(notificationService.markAsRead("user@example.com", 99L))
                .thenThrow(new ResourceNotFoundException("Notification not found"));

        mockMvc.perform(patch("/api/v1/notifications/99/read")
                        .header("Authorization", "Bearer user-token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void markAllAsRead_whenAuthenticated_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        when(notificationService.markAllAsRead("recruiter@example.com"))
                .thenReturn(new MessageResponse("All notifications marked as read."));

        mockMvc.perform(patch("/api/v1/notifications/read-all")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("All notifications marked as read."));
    }

    @Test
    void allNotificationEndpoints_whenUnauthenticated_return401() throws Exception {
        mockMvc.perform(get("/api/v1/notifications")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/notifications/unread-count")).andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/v1/notifications/1/read")).andExpect(status().isUnauthorized());
        mockMvc.perform(patch("/api/v1/notifications/read-all")).andExpect(status().isUnauthorized());
    }
}
