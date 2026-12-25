package org.hcl.backend.dto;

import org.hcl.backend.enums.ApplicationStatus;

import java.time.LocalDateTime;

public record ApplicationResponse(
        Long id,
        Long jobId,
        String jobTitle,
        String companyName,
        ApplicationStatus status,
        String coverNote,
        LocalDateTime appliedAt,
        Long resumeId,
        String resumeFileName
) {
}
