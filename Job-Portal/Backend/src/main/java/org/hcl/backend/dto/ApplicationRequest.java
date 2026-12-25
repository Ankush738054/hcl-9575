package org.hcl.backend.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record ApplicationRequest(
        @Size(max = 1000)
        String coverNote,
        @NotNull(message = "Resume is required")
        Long resumeId
) {
}
