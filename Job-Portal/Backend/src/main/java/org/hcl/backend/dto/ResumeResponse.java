package org.hcl.backend.dto;

import java.time.LocalDateTime;

public record ResumeResponse(
        Long id,
        String originalFileName,
        Long fileSize,
        LocalDateTime uploadedAt
) {
}
