package org.hcl.backend.dto;

import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record JobResponse(
        Long id,
        String title,
        String description,
        String location,
        JobType jobType,
        BigDecimal salaryMin,
        BigDecimal salaryMax,
        Integer experienceRequired,
        String skillsRequired,
        LocalDate deadline,
        JobStatus status,
        String companyName,
        Long companyId,
        String companyLogoUrl,
        LocalDateTime createdAt
) {
}
