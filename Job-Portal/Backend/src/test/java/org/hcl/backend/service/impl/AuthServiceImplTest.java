package org.hcl.backend.service.impl;

import org.hcl.backend.dto.ForgotPasswordRequest;
import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.LoginResponse;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.ResendOtpRequest;
import org.hcl.backend.dto.ResetPasswordRequest;
import org.hcl.backend.dto.UserResponse;
import org.hcl.backend.dto.VerifyEmailRequest;
import org.hcl.backend.entity.EmailVerificationOtp;
import org.hcl.backend.entity.PasswordResetToken;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.TooManyRequestsException;
import org.hcl.backend.exception.UnauthorizedException;
import org.hcl.backend.mapper.UserMapper;
import org.hcl.backend.repository.EmailVerificationOtpRepository;
import org.hcl.backend.repository.PasswordResetTokenRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.EmailService;
import org.hcl.backend.util.TokenUtil;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private EmailVerificationOtpRepository otpRepository;

    @Mock
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Mock
    private UserMapper userMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    @Mock
    private EmailService emailService;

    private AuthServiceImpl authService;

    @BeforeEach
    void setUp() {
        authService = new AuthServiceImpl(
                userRepository,
                otpRepository,
                passwordResetTokenRepository,
                userMapper,
                passwordEncoder,
                jwtUtil,
                emailService,
                10,
                5,
                60,
                3,
                30,
                "http://localhost:5173"
        );
    }

    @Test
    void register_whenValidCandidate_returnsUserResponse() {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", " Alice@Example.com ", "password123");
        User user = new User();
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setRole(Role.CANDIDATE);
        user.setPasswordHash("hashed");
        user.setActive(true);
        UserResponse expected = new UserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true);
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashed");
        when(passwordEncoder.encode(org.mockito.ArgumentMatchers.matches("\\d{6}"))).thenReturn("otp-hash");
        when(userMapper.toEntity(request, "hashed")).thenReturn(user);
        when(userRepository.save(user)).thenReturn(user);
        when(userMapper.toResponse(user)).thenReturn(expected);

        UserResponse actual = authService.register(request);

        assertThat(actual).isEqualTo(expected);
        assertThat(user.getEmail()).isEqualTo("alice@example.com");
        assertThat(user.getEmailVerified()).isFalse();

        ArgumentCaptor<EmailVerificationOtp> otpCaptor = ArgumentCaptor.forClass(EmailVerificationOtp.class);
        verify(otpRepository).save(otpCaptor.capture());
        assertThat(otpCaptor.getValue().getOtpHash()).isEqualTo("otp-hash");
        assertThat(otpCaptor.getValue().getAttempts()).isZero();
        assertThat(otpCaptor.getValue().isUsed()).isFalse();
        verify(emailService).sendVerificationOtp(eq("alice@example.com"), eq("Alice"), org.mockito.ArgumentMatchers.matches("\\d{6}"));
    }

    @Test
    void register_whenRoleIsAdmin_throwsForbidden() {
        RegisterRequest request = new RegisterRequest(Role.ADMIN, "Admin", "admin@example.com", "password123");

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void register_whenEmailExists_throwsConflict() {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", "alice@example.com", "password123");
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void login_whenValidCredentials_returnsLoginResponse() {
        LoginRequest request = new LoginRequest("alice@example.com", "password123");
        User user = new User();
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setRole(Role.CANDIDATE);
        user.setActive(true);
        user.setEmailVerified(true);
        UserResponse userResponse = new UserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "hashed")).thenReturn(true);
        when(jwtUtil.generateToken(user)).thenReturn("jwt-token");
        when(userMapper.toResponse(user)).thenReturn(userResponse);

        LoginResponse response = authService.login(request);

        assertThat(response.token()).isEqualTo("jwt-token");
        assertThat(response.user()).isEqualTo(userResponse);
    }

    @Test
    void login_whenUserNotFound_throwsUnauthorized() {
        LoginRequest request = new LoginRequest("missing@example.com", "password123");
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void login_whenWrongPassword_throwsUnauthorized() {
        LoginRequest request = new LoginRequest("alice@example.com", "wrongpass");
        User user = new User();
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setActive(true);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpass", "hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void login_whenAccountDeactivated_throwsUnauthorized() {
        LoginRequest request = new LoginRequest("alice@example.com", "password123");
        User user = new User();
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setActive(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "hashed")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void login_whenUnverifiedAndCorrectPassword_throwsForbidden() {
        LoginRequest request = new LoginRequest("alice@example.com", "password123");
        User user = new User();
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setActive(true);
        user.setEmailVerified(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "hashed")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(ForbiddenException.class)
                .hasMessageContaining("not verified");
    }

    @Test
    void verifyEmail_whenValidOtp_marksUserVerifiedAndInvalidatesOtps() {
        User user = new User();
        user.setEmail("alice@example.com");
        user.setEmailVerified(false);
        EmailVerificationOtp otp = new EmailVerificationOtp();
        otp.setUser(user);
        otp.setOtpHash("otp-hash");
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        otp.setAttempts(0);
        otp.setUsed(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(otpRepository.findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)).thenReturn(Optional.of(otp));
        when(passwordEncoder.matches("123456", "otp-hash")).thenReturn(true);

        MessageResponse response = authService.verifyEmail(new VerifyEmailRequest("alice@example.com", "123456"));

        assertThat(response.message()).isEqualTo("Email verified successfully.");
        assertThat(user.getEmailVerified()).isTrue();
        assertThat(otp.isUsed()).isTrue();
        verify(otpRepository).invalidateAllUnusedByUser(user);
    }

    @Test
    void verifyEmail_whenWrongOtp_incrementsAttemptsAndThrowsBadRequest() {
        User user = new User();
        user.setEmail("alice@example.com");
        user.setEmailVerified(false);
        EmailVerificationOtp otp = new EmailVerificationOtp();
        otp.setUser(user);
        otp.setOtpHash("otp-hash");
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        otp.setAttempts(1);
        otp.setUsed(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(otpRepository.findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)).thenReturn(Optional.of(otp));
        when(passwordEncoder.matches("000000", "otp-hash")).thenReturn(false);

        assertThatThrownBy(() -> authService.verifyEmail(new VerifyEmailRequest("alice@example.com", "000000")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Invalid or expired verification code");

        assertThat(otp.getAttempts()).isEqualTo(2);
        assertThat(otp.isUsed()).isFalse();
        verify(otpRepository).save(otp);
    }

    @Test
    void verifyEmail_whenFifthWrongOtp_marksUsedAndThrowsTooManyRequests() {
        User user = new User();
        user.setEmail("alice@example.com");
        user.setEmailVerified(false);
        EmailVerificationOtp otp = new EmailVerificationOtp();
        otp.setUser(user);
        otp.setOtpHash("otp-hash");
        otp.setExpiresAt(LocalDateTime.now().plusMinutes(5));
        otp.setAttempts(4);
        otp.setUsed(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(otpRepository.findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)).thenReturn(Optional.of(otp));
        when(passwordEncoder.matches("000000", "otp-hash")).thenReturn(false);

        assertThatThrownBy(() -> authService.verifyEmail(new VerifyEmailRequest("alice@example.com", "000000")))
                .isInstanceOf(TooManyRequestsException.class);

        assertThat(otp.getAttempts()).isEqualTo(5);
        assertThat(otp.isUsed()).isTrue();
        verify(otpRepository).save(otp);
    }

    @Test
    void verifyEmail_whenAlreadyVerifiedOrUnknown_throwsSameBadRequestMessage() {
        User verifiedUser = new User();
        verifiedUser.setEmail("verified@example.com");
        verifiedUser.setEmailVerified(true);
        when(userRepository.findByEmail("verified@example.com")).thenReturn(Optional.of(verifiedUser));
        when(userRepository.findByEmail("unknown@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.verifyEmail(new VerifyEmailRequest("verified@example.com", "123456")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Invalid or expired verification code");

        assertThatThrownBy(() -> authService.verifyEmail(new VerifyEmailRequest("unknown@example.com", "123456")))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Invalid or expired verification code");
    }

    @Test
    void resendOtp_whenUnknownOrVerifiedOrRateLimited_returnsSameGenericResponse() {
        String expectedMessage = "If an unverified account exists for this email, a verification code has been sent.";
        User verifiedUser = new User();
        verifiedUser.setEmail("verified@example.com");
        verifiedUser.setActive(true);
        verifiedUser.setEmailVerified(true);
        User unverifiedUser = new User();
        unverifiedUser.setEmail("alice@example.com");
        unverifiedUser.setActive(true);
        unverifiedUser.setEmailVerified(false);
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());
        when(userRepository.findByEmail("verified@example.com")).thenReturn(Optional.of(verifiedUser));
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(unverifiedUser));
        when(otpRepository.findTopByUserOrderByCreatedAtDesc(unverifiedUser)).thenReturn(Optional.empty());
        when(otpRepository.countByUserAndCreatedAtAfter(eq(unverifiedUser), any(LocalDateTime.class))).thenReturn(4L);

        assertThat(authService.resendOtp(new ResendOtpRequest("missing@example.com")).message()).isEqualTo(expectedMessage);
        assertThat(authService.resendOtp(new ResendOtpRequest("verified@example.com")).message()).isEqualTo(expectedMessage);
        assertThat(authService.resendOtp(new ResendOtpRequest("alice@example.com")).message()).isEqualTo(expectedMessage);
        verify(emailService, never()).sendVerificationOtp(anyString(), anyString(), anyString());
    }

    @Test
    void forgotPassword_whenActiveUser_savesHashedTokenAndSendsLink() {
        User user = new User();
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setActive(true);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));

        MessageResponse response = authService.forgotPassword(new ForgotPasswordRequest("alice@example.com"));

        assertThat(response.message()).isEqualTo("If an account exists for this email, a password reset link has been sent.");
        verify(passwordResetTokenRepository).invalidateAllUnusedByUser(user);
        ArgumentCaptor<PasswordResetToken> tokenCaptor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(passwordResetTokenRepository).save(tokenCaptor.capture());
        ArgumentCaptor<String> linkCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetEmail(eq("alice@example.com"), eq("Alice"), linkCaptor.capture());
        String rawToken = linkCaptor.getValue().substring(linkCaptor.getValue().indexOf("token=") + 6);
        assertThat(tokenCaptor.getValue().getTokenHash()).isEqualTo(TokenUtil.sha256Hex(rawToken));
    }

    @Test
    void resetPassword_whenValidToken_updatesPasswordAndMarksEmailVerified() {
        String rawToken = "valid-raw-token";
        User user = new User();
        user.setEmail("alice@example.com");
        user.setActive(true);
        user.setEmailVerified(false);
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setTokenHash(TokenUtil.sha256Hex(rawToken));
        resetToken.setExpiresAt(LocalDateTime.now().plusMinutes(10));
        resetToken.setUsed(false);
        when(passwordResetTokenRepository.findByTokenHash(TokenUtil.sha256Hex(rawToken))).thenReturn(Optional.of(resetToken));
        when(passwordEncoder.encode("newPassword123")).thenReturn("new-hash");

        MessageResponse response = authService.resetPassword(new ResetPasswordRequest(rawToken, "newPassword123"));

        assertThat(response.message()).isEqualTo("Password has been reset successfully.");
        assertThat(user.getPasswordHash()).isEqualTo("new-hash");
        assertThat(user.getEmailVerified()).isTrue();
        assertThat(resetToken.isUsed()).isTrue();
        verify(passwordResetTokenRepository).invalidateAllUnusedByUser(user);
        verify(otpRepository).invalidateAllUnusedByUser(user);
    }

    @Test
    void resetPassword_whenExpiredOrMissing_throwsBadRequest() {
        when(passwordResetTokenRepository.findByTokenHash(anyString())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.resetPassword(new ResetPasswordRequest("bad-token", "newPassword123")))
                .isInstanceOf(BadRequestException.class);
    }
}
