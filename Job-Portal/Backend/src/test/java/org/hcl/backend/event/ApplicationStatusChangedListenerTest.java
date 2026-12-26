// Unit tests verifying ApplicationStatusChangedListener sends emails and swallows errors.
package org.hcl.backend.event;

import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.service.EmailService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.verify;

@ExtendWith(MockitoExtension.class)
class ApplicationStatusChangedListenerTest {

    @Mock
    private EmailService emailService;

    @InjectMocks
    private ApplicationStatusChangedListener listener;

    @Test
    void onApplicationStatusChanged_sendsStatusChangeEmail() {
        ApplicationStatusChangedEvent event = new ApplicationStatusChangedEvent(
                10L,
                "alice@example.com",
                "Alice",
                "Backend Developer",
                "Acme Corp",
                ApplicationStatus.APPLIED,
                ApplicationStatus.SHORTLISTED
        );

        listener.onApplicationStatusChanged(event);

        verify(emailService).sendApplicationStatusChangedEmail(
                "alice@example.com",
                "Alice",
                "Backend Developer",
                "Acme Corp",
                ApplicationStatus.SHORTLISTED
        );
    }

    @Test
    void onApplicationStatusChanged_whenEmailServiceThrows_swallowsError() {
        ApplicationStatusChangedEvent event = new ApplicationStatusChangedEvent(
                10L,
                "alice@example.com",
                "Alice",
                "Backend Developer",
                "Acme Corp",
                ApplicationStatus.APPLIED,
                ApplicationStatus.SHORTLISTED
        );
        doThrow(new RuntimeException("SMTP down"))
                .when(emailService)
                .sendApplicationStatusChangedEmail(
                        "alice@example.com",
                        "Alice",
                        "Backend Developer",
                        "Acme Corp",
                        ApplicationStatus.SHORTLISTED
                );

        assertThatCode(() -> listener.onApplicationStatusChanged(event)).doesNotThrowAnyException();
    }
}
