package org.hcl.backend.dto;

public record JobApplicationStat(
        Long jobId,
        String jobTitle,
        long count
) {
}
