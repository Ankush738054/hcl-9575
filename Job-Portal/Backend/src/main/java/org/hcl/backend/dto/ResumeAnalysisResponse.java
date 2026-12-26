package org.hcl.backend.dto;

import java.time.LocalDateTime;

public record ResumeAnalysisResponse(
        Long id,
        Long resumeId,
        Long jobId,
        Integer score,
        String strengths,
        String missingSkills,
        String suggestions,
        LocalDateTime createdAt
) {
}
