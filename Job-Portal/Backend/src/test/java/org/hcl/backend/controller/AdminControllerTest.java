package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.AdminStatsResponse;
import org.hcl.backend.dto.AdminUserResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.UserStatusRequest;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.AdminService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AdminController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class AdminControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AdminService adminService;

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
    void getUsers_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/admin/users"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getUsers_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getUsers_whenAdminRole_returns200() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");
        AdminUserResponse user = new AdminUserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true, LocalDateTime.now());
        PageResponse<AdminUserResponse> page = new PageResponse<>(List.of(user), 0, 10, 1, 1, true);
        when(adminService.getUsers(any(), any(), any(Pageable.class))).thenReturn(page);

        mockMvc.perform(get("/api/v1/admin/users")
                        .header("Authorization", "Bearer admin-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].email").value("alice@example.com"));
    }

    @Test
    void updateUserStatus_whenActiveNull_returns400() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");
        UserStatusRequest request = new UserStatusRequest(null);

        mockMvc.perform(patch("/api/v1/admin/users/2/status")
                        .header("Authorization", "Bearer admin-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("active"));
    }

    @Test
    void updateUserStatus_whenDeactivatingSelf_returns409() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");
        UserStatusRequest request = new UserStatusRequest(false);
        when(adminService.updateUserStatus(eq(1L), eq("admin@example.com"), any(UserStatusRequest.class)))
                .thenThrow(new ConflictException("You cannot deactivate your own account"));

        mockMvc.perform(patch("/api/v1/admin/users/1/status")
                        .header("Authorization", "Bearer admin-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void getStats_whenRecruiterRole_returns403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");

        mockMvc.perform(get("/api/v1/admin/stats")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getStats_whenAdminRole_returns200() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");
        AdminStatsResponse stats = new AdminStatsResponse(10, 6, 3, 1, 8, 5, 3, 20);
        when(adminService.getStats()).thenReturn(stats);

        mockMvc.perform(get("/api/v1/admin/stats")
                        .header("Authorization", "Bearer admin-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalUsers").value(10))
                .andExpect(jsonPath("$.totalApplications").value(20));
    }
}
