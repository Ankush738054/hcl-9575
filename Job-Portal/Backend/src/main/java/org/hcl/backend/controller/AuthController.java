package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.ForgotPasswordRequest;
import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.LoginResponse;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.ResendOtpRequest;
import org.hcl.backend.dto.ResetPasswordRequest;
import org.hcl.backend.dto.UserResponse;
import org.hcl.backend.dto.VerifyEmailRequest;
import org.hcl.backend.service.AuthService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/auth")
public class AuthController {
    private final AuthService authService;

    public AuthController(AuthService authService) {
        this.authService = authService;
    }

    @PostMapping("/register")
    public ResponseEntity<UserResponse> register(@Valid @RequestBody RegisterRequest registerRequest){
        return ResponseEntity.status(HttpStatus.CREATED).body(authService.register(registerRequest));
    }
    @PostMapping("/login")
    public ResponseEntity<LoginResponse> login(@Valid @RequestBody LoginRequest loginRequest){
        return ResponseEntity.ok(authService.login(loginRequest));
    }

    @PostMapping("/verify-email")
    public ResponseEntity<MessageResponse> verifyEmail(@Valid @RequestBody VerifyEmailRequest verifyEmailRequest){
        return ResponseEntity.ok(authService.verifyEmail(verifyEmailRequest));
    }

    @PostMapping("/resend-otp")
    public ResponseEntity<MessageResponse> resendOtp(@Valid @RequestBody ResendOtpRequest resendOtpRequest){
        return ResponseEntity.ok(authService.resendOtp(resendOtpRequest));
    }

    @PostMapping("/forgot-password")
    public ResponseEntity<MessageResponse> forgotPassword(@Valid @RequestBody ForgotPasswordRequest forgotPasswordRequest){
        return ResponseEntity.ok(authService.forgotPassword(forgotPasswordRequest));
    }

    @PostMapping("/reset-password")
    public ResponseEntity<MessageResponse> resetPassword(@Valid @RequestBody ResetPasswordRequest resetPasswordRequest){
        return ResponseEntity.ok(authService.resetPassword(resetPasswordRequest));
    }
}
