// Event carrying plain values published when an application status changes.
package org.hcl.backend.event;

import org.hcl.backend.enums.ApplicationStatus;

public record ApplicationStatusChangedEvent(
        Long applicationId,
        String candidateEmail,
        String candidateName,
        String jobTitle,
        String companyName,
        ApplicationStatus previousStatus,
        ApplicationStatus newStatus
) {
}
