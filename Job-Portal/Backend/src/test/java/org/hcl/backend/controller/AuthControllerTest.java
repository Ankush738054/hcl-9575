package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.ForgotPasswordRequest;
import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.LoginResponse;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.ResendOtpRequest;
import org.hcl.backend.dto.ResetPasswordRequest;
import org.hcl.backend.dto.UserResponse;
import org.hcl.backend.dto.VerifyEmailRequest;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.TooManyRequestsException;
import org.hcl.backend.exception.UnauthorizedException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.AuthService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(AuthController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class AuthControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private AuthService authService;

    @MockitoBean
    private JwtUtil jwtUtil;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void register_whenValidRequest_returns201() throws Exception {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", "alice@example.com", "password123");
        UserResponse response = new UserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true);
        when(authService.register(any(RegisterRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.email").value("alice@example.com"))
                .andExpect(jsonPath("$.role").value("CANDIDATE"));
    }

    @Test
    void register_whenInvalidInput_returns400() throws Exception {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "", "not-an-email", "short");

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void register_whenEmailExists_returns409() throws Exception {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", "alice@example.com", "password123");
        when(authService.register(any(RegisterRequest.class))).thenThrow(new ConflictException("User already registered"));

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void login_whenValidCredentials_returns200() throws Exception {
        LoginRequest request = new LoginRequest("alice@example.com", "password123");
        UserResponse user = new UserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true);
        LoginResponse response = new LoginResponse("jwt-token", user);
        when(authService.login(any(LoginRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").value("jwt-token"))
                .andExpect(jsonPath("$.user.email").value("alice@example.com"));
    }

    @Test
    void login_whenBlankPassword_returns400() throws Exception {
        LoginRequest request = new LoginRequest("alice@example.com", "");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void login_whenWrongPassword_returns401() throws Exception {
        LoginRequest request = new LoginRequest("alice@example.com", "wrongpass");
        when(authService.login(any(LoginRequest.class))).thenThrow(new UnauthorizedException("Wrong Credentials"));

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void verifyEmail_whenValid_returns200() throws Exception {
        VerifyEmailRequest request = new VerifyEmailRequest("alice@example.com", "123456");
        when(authService.verifyEmail(any(VerifyEmailRequest.class)))
                .thenReturn(new MessageResponse("Email verified successfully."));

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Email verified successfully."));
    }

    @Test
    void verifyEmail_whenInvalidOtpFormat_returns400() throws Exception {
        VerifyEmailRequest request = new VerifyEmailRequest("alice@example.com", "abc");

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void verifyEmail_whenTooManyAttempts_returns429() throws Exception {
        VerifyEmailRequest request = new VerifyEmailRequest("alice@example.com", "123456");
        when(authService.verifyEmail(any(VerifyEmailRequest.class)))
                .thenThrow(new TooManyRequestsException("Maximum verification attempts exceeded. Please request a new code."));

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isTooManyRequests())
                .andExpect(jsonPath("$.status").value(429));
    }

    @Test
    void resendOtp_whenValid_returns200() throws Exception {
        ResendOtpRequest request = new ResendOtpRequest("alice@example.com");
        when(authService.resendOtp(any(ResendOtpRequest.class)))
                .thenReturn(new MessageResponse("If an unverified account exists for this email, a verification code has been sent."));

        mockMvc.perform(post("/api/v1/auth/resend-otp")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void forgotPassword_whenValid_returns200() throws Exception {
        ForgotPasswordRequest request = new ForgotPasswordRequest("alice@example.com");
        when(authService.forgotPassword(any(ForgotPasswordRequest.class)))
                .thenReturn(new MessageResponse("If an account exists for this email, a password reset link has been sent."));

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").isNotEmpty());
    }

    @Test
    void resetPassword_whenValid_returns200() throws Exception {
        ResetPasswordRequest request = new ResetPasswordRequest("some-token", "newPassword123");
        when(authService.resetPassword(any(ResetPasswordRequest.class)))
                .thenReturn(new MessageResponse("Password has been reset successfully."));

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Password has been reset successfully."));
    }

    @Test
    void resetPassword_whenInvalidToken_returns400() throws Exception {
        ResetPasswordRequest request = new ResetPasswordRequest("bad-token", "newPassword123");
        when(authService.resetPassword(any(ResetPasswordRequest.class)))
                .thenThrow(new BadRequestException("Invalid or expired password reset token"));

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }
}
