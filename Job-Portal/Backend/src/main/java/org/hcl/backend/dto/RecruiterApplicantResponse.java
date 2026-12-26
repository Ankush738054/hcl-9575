package org.hcl.backend.dto;

import org.hcl.backend.enums.ApplicationStatus;

import java.time.LocalDateTime;

public record RecruiterApplicantResponse(
        Long applicationId,
        String candidateName,
        String candidateEmail,
        ApplicationStatus status,
        String coverNote,
        String recruiterNote,
        LocalDateTime appliedAt,
        Long resumeId,
        String resumeFileName,
        boolean hasCandidatePhoto,
        boolean aiConsent
) {
}
