package org.hcl.backend.dto;

import jakarta.validation.constraints.AssertTrue;
import jakarta.validation.constraints.NotNull;

public record ResumeAnalysisRequest(
        @NotNull(message = "Consent is required")
        @AssertTrue(message = "You must consent to send your resume data for AI analysis")
        Boolean consent,
        Long jobId
) {
}
