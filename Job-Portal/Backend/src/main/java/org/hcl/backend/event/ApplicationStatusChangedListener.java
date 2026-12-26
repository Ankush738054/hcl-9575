// Async post-commit listener that sends application status change emails safely.
package org.hcl.backend.event;

import org.hcl.backend.service.EmailService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.transaction.event.TransactionPhase;
import org.springframework.transaction.event.TransactionalEventListener;

@Component
public class ApplicationStatusChangedListener {

    private static final Logger log = LoggerFactory.getLogger(ApplicationStatusChangedListener.class);

    private final EmailService emailService;

    public ApplicationStatusChangedListener(EmailService emailService) {
        this.emailService = emailService;
    }

    @Async
    @TransactionalEventListener(phase = TransactionPhase.AFTER_COMMIT)
    public void onApplicationStatusChanged(ApplicationStatusChangedEvent event) {
        try {
            emailService.sendApplicationStatusChangedEmail(
                    event.candidateEmail(),
                    event.candidateName(),
                    event.jobTitle(),
                    event.companyName(),
                    event.newStatus()
            );
        } catch (Exception ex) {
            log.error("Failed to send status change email for application {} to {}: {}",
                    event.applicationId(), event.candidateEmail(), ex.getMessage());
        }
    }
}
