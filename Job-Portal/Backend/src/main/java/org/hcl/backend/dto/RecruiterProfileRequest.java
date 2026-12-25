package org.hcl.backend.dto;

import jakarta.validation.constraints.Size;

public record RecruiterProfileRequest(
        @Size(max = 100, message = "Designation must not exceed 100 characters")
        String designation
) {
    public RecruiterProfileRequest {
        if (designation != null) {
            String trimmed = designation.trim();
            designation = trimmed.isEmpty() ? null : trimmed;
        }
    }
}
