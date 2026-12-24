package org.hcl.backend.config;

import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.repository.UserRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class AdminSeed implements CommandLineRunner {
    private static final Logger log = LoggerFactory.getLogger(AdminSeed.class);
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    @Value("${admin.name}")
    private String adminName;
    @Value("${admin.email}")
    private String adminEmail;
    @Value("${admin.password}")
    private String adminPassword;

    public AdminSeed(UserRepository userRepository, PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) throws Exception {
        String email = adminEmail.trim().toLowerCase();
        userRepository.findByEmail(email).ifPresentOrElse(
                existing -> {
                    if (!Boolean.TRUE.equals(existing.getEmailVerified())) {
                        existing.setEmailVerified(true);
                        userRepository.save(existing);
                        log.info("Existing admin user marked as email verified");
                    }
                },
                () -> {
                    User user = new User();
                    user.setFullName(adminName);
                    user.setEmail(email);
                    user.setPasswordHash(passwordEncoder.encode(adminPassword));
                    user.setRole(Role.ADMIN);
                    user.setActive(true);
                    user.setEmailVerified(true);
                    userRepository.save(user);
                    log.info("Admin user created");
                }
        );
    }
}
