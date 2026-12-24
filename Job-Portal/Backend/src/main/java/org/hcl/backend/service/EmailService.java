package org.hcl.backend.service;

public interface EmailService {
    void sendVerificationOtp(String toEmail, String fullName, String otp);
    void sendPasswordResetEmail(String toEmail, String fullName, String resetLink);
}
