package org.hcl.backend.service.impl;

import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.mail.MailException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Service;

@Service
public class EmailServiceImpl implements EmailService {

    private static final Logger log = LoggerFactory.getLogger(EmailServiceImpl.class);

    private final JavaMailSender mailSender;
    private final String fromAddress;
    private final int otpExpirationMinutes;
    private final int resetTokenExpirationMinutes;

    public EmailServiceImpl(JavaMailSender mailSender,
                            @Value("${app.mail.from:}") String fromAddress,
                            @Value("${app.auth.otp-expiration-minutes:10}") int otpExpirationMinutes,
                            @Value("${app.auth.reset-token-expiration-minutes:30}") int resetTokenExpirationMinutes) {
        this.mailSender = mailSender;
        this.fromAddress = fromAddress;
        this.otpExpirationMinutes = otpExpirationMinutes;
        this.resetTokenExpirationMinutes = resetTokenExpirationMinutes;
    }

    @Override
    public void sendVerificationOtp(String toEmail, String fullName, String otp) {
        String subject = "Verify your Job Portal email";
        String body = """
                Hi %s,

                Your email verification code is: %s

                This code expires in %d minutes. If you did not create an account, you can ignore this email.
                """.formatted(fullName, otp, otpExpirationMinutes);
        send(toEmail, subject, body, "verification OTP");
    }

    @Override
    public void sendPasswordResetEmail(String toEmail, String fullName, String resetLink) {
        String subject = "Reset your Job Portal password";
        String body = """
                Hi %s,

                We received a request to reset your password. Use the link below to set a new password:

                %s

                This link expires in %d minutes. If you did not request a password reset, you can ignore this email.
                """.formatted(fullName, resetLink, resetTokenExpirationMinutes);
        send(toEmail, subject, body, "password reset");
    }

    @Override
    public void sendApplicationStatusChangedEmail(String toEmail,
                                                  String fullName,
                                                  String jobTitle,
                                                  String companyName,
                                                  ApplicationStatus newStatus) {
        String safeJobTitle = stripLineBreaks(jobTitle);
        String subject = "Application status updated: " + safeJobTitle;
        String body = """
                Hi %s,

                Your application for %s at %s has been updated to: %s.

                Sign in to Job Portal to view the latest details.
                """.formatted(fullName, jobTitle, companyName, newStatus);
        send(toEmail, subject, body, "application status change");
    }

    private String stripLineBreaks(String value) {
        return value == null ? "" : value.replaceAll("[\\r\\n]+", " ").trim();
    }

    private void send(String toEmail, String subject, String body, String emailType) {
        try {
            SimpleMailMessage message = new SimpleMailMessage();
            if (fromAddress != null && !fromAddress.isBlank()) {
                message.setFrom(fromAddress);
            }
            message.setTo(toEmail);
            message.setSubject(subject);
            message.setText(body);
            mailSender.send(message);
        } catch (MailException ex) {
            log.error("Failed to send {} email to {}: {}", emailType, toEmail, ex.getMessage());
        }
    }
}
