package org.hcl.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.PositiveOrZero;
import jakarta.validation.constraints.Size;
import org.hcl.backend.enums.JobType;

import java.math.BigDecimal;
import java.time.LocalDate;

public record JobRequest(
        @NotBlank(message = "Title cannot be blank")
        @Size(max = 255, message = "Title must not exceed 255 characters")
        String title,
        @NotBlank(message = "Description cannot be blank")
        @Size(max = 50000, message = "Description must not exceed 50000 characters")
        String description,
        @NotBlank(message = "Location cannot be blank")
        @Size(max = 255, message = "Location must not exceed 255 characters")
        String location,
        @NotNull(message = "job type is required")
        JobType jobType,
        @PositiveOrZero(message = "salary cannot be negative")
        BigDecimal salaryMin,
        @PositiveOrZero(message = "salary cannot be negative")
        BigDecimal salaryMax,
        @NotNull
        @PositiveOrZero(message = "experience can not be negative")
        Integer experienceRequired,
        @Size(max = 1000, message = "skills must not exceed 1000 characters")
        String skillsRequired,
        LocalDate deadline
) {
}
