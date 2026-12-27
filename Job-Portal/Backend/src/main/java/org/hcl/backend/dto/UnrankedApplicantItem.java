package org.hcl.backend.dto;

import org.hcl.backend.enums.ApplicationStatus;

public record UnrankedApplicantItem(
        Long applicationId,
        String candidateName,
        String candidateEmail,
        ApplicationStatus status,
        String reason
) {
}
