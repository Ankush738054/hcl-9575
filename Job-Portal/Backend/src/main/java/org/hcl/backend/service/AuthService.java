package org.hcl.backend.service;

import org.hcl.backend.dto.ForgotPasswordRequest;
import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.LoginResponse;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.ResendOtpRequest;
import org.hcl.backend.dto.ResetPasswordRequest;
import org.hcl.backend.dto.UserResponse;
import org.hcl.backend.dto.VerifyEmailRequest;

public interface AuthService {
    UserResponse register(RegisterRequest request);
    LoginResponse login(LoginRequest request);
    MessageResponse verifyEmail(VerifyEmailRequest request);
    MessageResponse resendOtp(ResendOtpRequest request);
    MessageResponse forgotPassword(ForgotPasswordRequest request);
    MessageResponse resetPassword(ResetPasswordRequest request);
}
