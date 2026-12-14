package org.hcl.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.hcl.backend.enums.ApplicationStatus;

public record StatusUpdateRequest(
        @NotNull(message = "Status is required")
        ApplicationStatus status,
        @Size(max = 1000, message = "RecruiterNote must not exceed 1000 character")
        String recruiterNote
) {
}
