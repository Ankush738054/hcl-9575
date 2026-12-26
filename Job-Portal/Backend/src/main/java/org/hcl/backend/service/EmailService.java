package org.hcl.backend.service;

import org.hcl.backend.enums.ApplicationStatus;

public interface EmailService {
    void sendVerificationOtp(String toEmail, String fullName, String otp);
    void sendPasswordResetEmail(String toEmail, String fullName, String resetLink);
    void sendApplicationStatusChangedEmail(String toEmail, String fullName, String jobTitle, String companyName, ApplicationStatus newStatus);
}
