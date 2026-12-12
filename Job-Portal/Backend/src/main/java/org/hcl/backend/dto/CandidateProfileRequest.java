package org.hcl.backend.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record CandidateProfileRequest(
        @Pattern(regexp = "^\\d{10}$", message = "Phone must be exactly 10 digits")
        String phone,
        @Size(max = 255, message = "Headline should not exceed 255 character")
        String headline,
        @Size(max = 1000, message = "Skills should not exceed 1000 character")
        String skills,
        @Max(value = 60, message = "Experience can not exceed 60 years")
        @Min(value = 0, message = "Experience can not be negative")
        Integer experienceYears,
        @Size(max = 1000, message = "Education should not be greater than 1000 character")
        String education
) {
}
