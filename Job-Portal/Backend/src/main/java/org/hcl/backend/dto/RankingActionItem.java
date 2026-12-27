package org.hcl.backend.dto;

import org.hcl.backend.enums.ApplicationStatus;

public record RankingActionItem(
        Long applicationId,
        String candidateName,
        String candidateEmail,
        Integer score,
        ApplicationStatus previousStatus,
        ApplicationStatus targetStatus,
        String reason
) {
}
