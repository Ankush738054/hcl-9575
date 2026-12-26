// Response DTO representing a saved job with its job details and saved timestamp.
package org.hcl.backend.dto;

import java.time.LocalDateTime;

public record SavedJobResponse(
        JobResponse job,
        LocalDateTime savedAt
) {
}
