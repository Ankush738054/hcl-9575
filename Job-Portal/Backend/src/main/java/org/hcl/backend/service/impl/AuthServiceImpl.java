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
import org.hcl.backend.service.AuthService;
import org.hcl.backend.service.EmailService;
import org.hcl.backend.util.TokenUtil;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.Optional;

@Service
public class AuthServiceImpl implements AuthService {

    private static final String GENERIC_RESEND_MESSAGE =
            "If an unverified account exists for this email, a verification code has been sent.";
    private static final String GENERIC_FORGOT_PASSWORD_MESSAGE =
            "If an account exists for this email, a password reset link has been sent.";

    private final UserRepository userRepository;
    private final EmailVerificationOtpRepository otpRepository;
    private final PasswordResetTokenRepository passwordResetTokenRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;
    private final EmailService emailService;
    private final int otpExpirationMinutes;
    private final int otpMaxAttempts;
    private final int otpResendCooldownSeconds;
    private final int otpMaxResendsPerHour;
    private final int resetTokenExpirationMinutes;
    private final String frontendUrl;

    public AuthServiceImpl(UserRepository userRepository,
                           EmailVerificationOtpRepository otpRepository,
                           PasswordResetTokenRepository passwordResetTokenRepository,
                           UserMapper userMapper,
                           PasswordEncoder passwordEncoder,
                           JwtUtil jwtUtil,
                           EmailService emailService,
                           @Value("${app.auth.otp-expiration-minutes:10}") int otpExpirationMinutes,
                           @Value("${app.auth.otp-max-attempts:5}") int otpMaxAttempts,
                           @Value("${app.auth.otp-resend-cooldown-seconds:60}") int otpResendCooldownSeconds,
                           @Value("${app.auth.otp-max-resends-per-hour:3}") int otpMaxResendsPerHour,
                           @Value("${app.auth.reset-token-expiration-minutes:30}") int resetTokenExpirationMinutes,
                           @Value("${app.frontend-url:http://localhost:5173}") String frontendUrl) {
        this.userRepository = userRepository;
        this.otpRepository = otpRepository;
        this.passwordResetTokenRepository = passwordResetTokenRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
        this.emailService = emailService;
        this.otpExpirationMinutes = otpExpirationMinutes;
        this.otpMaxAttempts = otpMaxAttempts;
        this.otpResendCooldownSeconds = otpResendCooldownSeconds;
        this.otpMaxResendsPerHour = otpMaxResendsPerHour;
        this.resetTokenExpirationMinutes = resetTokenExpirationMinutes;
        this.frontendUrl = frontendUrl.endsWith("/")
                ? frontendUrl.substring(0, frontendUrl.length() - 1)
                : frontendUrl;
    }

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (request.role() == Role.ADMIN) throw new ForbiddenException("Unauthorized role access");
        if (userRepository.existsByEmail(email)) throw new ConflictException("User already registered");
        String passwordHash = passwordEncoder.encode(request.password());
        User user = userMapper.toEntity(request, passwordHash);
        user.setEmail(email);
        user.setEmailVerified(false);
        User savedUser = userRepository.save(user);

        issueVerificationOtp(savedUser);

        return userMapper.toResponse(savedUser);
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new UnauthorizedException("Wrong Credentials"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())) {
            throw new UnauthorizedException("Wrong Credentials");
        }
        if (!user.getActive()) {
            throw new UnauthorizedException("Account is Deactivated");
        }
        if (!Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new ForbiddenException("Email is not verified. Please verify your email before logging in.");
        }
        String token = jwtUtil.generateToken(user);
        return new LoginResponse(token, userMapper.toResponse(user));
    }

    @Override
    @Transactional(noRollbackFor = {BadRequestException.class, TooManyRequestsException.class})
    public MessageResponse verifyEmail(VerifyEmailRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email)
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification code"));

        if (Boolean.TRUE.equals(user.getEmailVerified())) {
            throw new BadRequestException("Invalid or expired verification code");
        }

        EmailVerificationOtp otpEntity = otpRepository
                .findTopByUserAndUsedFalseOrderByCreatedAtDesc(user)
                .orElseThrow(() -> new BadRequestException("Invalid or expired verification code"));

        LocalDateTime now = LocalDateTime.now();
        if (otpEntity.getExpiresAt().isBefore(now)) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new BadRequestException("Invalid or expired verification code");
        }

        if (otpEntity.getAttempts() >= otpMaxAttempts) {
            otpEntity.setUsed(true);
            otpRepository.save(otpEntity);
            throw new TooManyRequestsException("Maximum verification attempts exceeded. Please request a new code.");
        }

        if (!passwordEncoder.matches(request.otp(), otpEntity.getOtpHash())) {
            int updatedAttempts = otpEntity.getAttempts() + 1;
            otpEntity.setAttempts(updatedAttempts);
            if (updatedAttempts >= otpMaxAttempts) {
                otpEntity.setUsed(true);
                otpRepository.save(otpEntity);
                throw new TooManyRequestsException("Maximum verification attempts exceeded. Please request a new code.");
            }
            otpRepository.save(otpEntity);
            throw new BadRequestException("Invalid or expired verification code");
        }

        otpEntity.setUsed(true);
        otpRepository.save(otpEntity);
        user.setEmailVerified(true);
        userRepository.save(user);
        otpRepository.invalidateAllUnusedByUser(user);

        return new MessageResponse("Email verified successfully.");
    }

    @Override
    @Transactional
    public MessageResponse resendOtp(ResendOtpRequest request) {
        String email = request.email().trim().toLowerCase();
        Optional<User> optionalUser = userRepository.findByEmail(email);
        if (optionalUser.isEmpty()) {
            return new MessageResponse(GENERIC_RESEND_MESSAGE);
        }

        User user = optionalUser.get();
        if (Boolean.TRUE.equals(user.getEmailVerified()) || !Boolean.TRUE.equals(user.getActive())) {
            return new MessageResponse(GENERIC_RESEND_MESSAGE);
        }

        LocalDateTime now = LocalDateTime.now();
        Optional<EmailVerificationOtp> latestOtp = otpRepository.findTopByUserOrderByCreatedAtDesc(user);
        if (latestOtp.isPresent()
                && latestOtp.get().getCreatedAt() != null
                && latestOtp.get().getCreatedAt().isAfter(now.minusSeconds(otpResendCooldownSeconds))) {
            return new MessageResponse(GENERIC_RESEND_MESSAGE);
        }

        long recentCount = otpRepository.countByUserAndCreatedAtAfter(user, now.minusHours(1));
        if (recentCount >= otpMaxResendsPerHour + 1L) {
            return new MessageResponse(GENERIC_RESEND_MESSAGE);
        }

        otpRepository.invalidateAllUnusedByUser(user);
        issueVerificationOtp(user);

        return new MessageResponse(GENERIC_RESEND_MESSAGE);
    }

    @Override
    @Transactional
    public MessageResponse forgotPassword(ForgotPasswordRequest request) {
        String email = request.email().trim().toLowerCase();
        Optional<User> optionalUser = userRepository.findByEmail(email);
        if (optionalUser.isEmpty()) {
            return new MessageResponse(GENERIC_FORGOT_PASSWORD_MESSAGE);
        }

        User user = optionalUser.get();
        if (!Boolean.TRUE.equals(user.getActive())) {
            return new MessageResponse(GENERIC_FORGOT_PASSWORD_MESSAGE);
        }

        passwordResetTokenRepository.invalidateAllUnusedByUser(user);

        String rawToken = TokenUtil.generateResetToken();
        PasswordResetToken resetToken = new PasswordResetToken();
        resetToken.setUser(user);
        resetToken.setTokenHash(TokenUtil.sha256Hex(rawToken));
        resetToken.setExpiresAt(LocalDateTime.now().plusMinutes(resetTokenExpirationMinutes));
        resetToken.setUsed(false);
        passwordResetTokenRepository.save(resetToken);

        String resetLink = frontendUrl + "/reset-password?token=" + rawToken;
        String recipientEmail = user.getEmail();
        String recipientName = user.getFullName();
        runAfterCommit(() -> emailService.sendPasswordResetEmail(recipientEmail, recipientName, resetLink));

        return new MessageResponse(GENERIC_FORGOT_PASSWORD_MESSAGE);
    }

    @Override
    @Transactional
    public MessageResponse resetPassword(ResetPasswordRequest request) {
        String tokenHash = TokenUtil.sha256Hex(request.token());
        PasswordResetToken resetToken = passwordResetTokenRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new BadRequestException("Invalid or expired password reset token"));

        if (resetToken.isUsed() || resetToken.getExpiresAt().isBefore(LocalDateTime.now())) {
            throw new BadRequestException("Invalid or expired password reset token");
        }

        User user = resetToken.getUser();
        if (!Boolean.TRUE.equals(user.getActive())) {
            throw new ForbiddenException("Account is Deactivated");
        }

        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setEmailVerified(true);
        userRepository.save(user);

        resetToken.setUsed(true);
        passwordResetTokenRepository.save(resetToken);
        passwordResetTokenRepository.invalidateAllUnusedByUser(user);
        otpRepository.invalidateAllUnusedByUser(user);

        return new MessageResponse("Password has been reset successfully.");
    }

    private void issueVerificationOtp(User user) {
        String rawOtp = TokenUtil.generateOtp();
        EmailVerificationOtp otpEntity = new EmailVerificationOtp();
        otpEntity.setUser(user);
        otpEntity.setOtpHash(passwordEncoder.encode(rawOtp));
        otpEntity.setExpiresAt(LocalDateTime.now().plusMinutes(otpExpirationMinutes));
        otpEntity.setAttempts(0);
        otpEntity.setUsed(false);
        otpRepository.save(otpEntity);

        String recipientEmail = user.getEmail();
        String recipientName = user.getFullName();
        runAfterCommit(() -> emailService.sendVerificationOtp(recipientEmail, recipientName, rawOtp));
    }

    private void runAfterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }
}
