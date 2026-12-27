package org.hcl.backend.dto;

import org.hcl.backend.enums.ApplicationStatus;

import java.time.LocalDateTime;

public record RankedApplicantItem(
        Long applicationId,
        Long resumeId,
        String candidateName,
        String candidateEmail,
        ApplicationStatus status,
        Integer score,
        String strengths,
        String missingSkills,
        String suggestions,
        LocalDateTime analyzedAt
) {
}
