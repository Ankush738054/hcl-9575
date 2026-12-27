package org.hcl.backend.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ResumeAnalysisRequest(
        @NotNull(message = "Consent is required")
        @AssertTrue(message = "You must consent to send your resume data for AI analysis")
        Boolean consent,
        Long jobId,
        @Size(max = 10000, message = "Job description must not exceed 10000 characters")
        String jobDescription
) {
    public ResumeAnalysisRequest(Boolean consent, Long jobId) {
        this(consent, jobId, null);
    }
}
