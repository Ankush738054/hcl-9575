package org.hcl.backend.service;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ResumeTextSanitizerTest {

    @Test
    void sanitizeMasksNameEmailPhoneAndUrls() {
        String raw = """
                Alice Johnson
                Email: alice.johnson@example.com
                Backup: contact@other-domain.org
                Phone: +91 98765 43210
                Alt: (555) 123-4567
                Portfolio: https://alice.dev/projects
                LinkedIn: linkedin.com/in/alice-johnson
                GitHub: www.github.com/alicej
                Experience: 2020 - 2024 Software Engineer (Alice)
                """;

        String sanitized = ResumeTextSanitizer.sanitize(raw, "Alice Johnson", "alice.johnson@example.com");

        assertThat(sanitized)
                .doesNotContain("Alice")
                .doesNotContain("Johnson")
                .doesNotContain("alice.johnson@example.com")
                .doesNotContain("contact@other-domain.org")
                .doesNotContain("98765 43210")
                .doesNotContain("(555) 123-4567")
                .doesNotContain("https://alice.dev/projects")
                .doesNotContain("linkedin.com/in/alice-johnson")
                .doesNotContain("www.github.com/alicej")
                .contains("[NAME]")
                .contains("[EMAIL]")
                .contains("[PHONE]")
                .contains("[URL]")
                .contains("2020 - 2024");
    }

    @Test
    void sanitizeCapsTextAt15000Characters() {
        String raw = "A".repeat(20_000);

        String sanitized = ResumeTextSanitizer.sanitize(raw, "Alice Johnson", "alice@example.com");

        assertThat(sanitized).hasSize(ResumeTextSanitizer.MAX_LENGTH);
    }

    @Test
    void sanitizeHandlesNullAndBlankInput() {
        assertThat(ResumeTextSanitizer.sanitize(null, "Alice", "alice@example.com")).isEmpty();
        assertThat(ResumeTextSanitizer.sanitize("   ", "Alice", "alice@example.com")).isEmpty();
    }
}
