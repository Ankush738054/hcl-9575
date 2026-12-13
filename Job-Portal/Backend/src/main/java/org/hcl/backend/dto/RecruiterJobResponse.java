package org.hcl.backend.dto;

public record RecruiterJobResponse(
        JobResponse job,
        long applicationCount
) {
}
