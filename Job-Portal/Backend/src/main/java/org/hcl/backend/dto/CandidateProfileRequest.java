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
        String education,
        @Size(max = 2000, message = "About should not exceed 2000 characters")
        String about,
        @Size(max = 255, message = "Location should not exceed 255 characters")
        String location,
        @Size(max = 255, message = "LinkedIn URL should not exceed 255 characters")
        @Pattern(regexp = "^https?://\\S+$", message = "LinkedIn URL must start with http:// or https://")
        String linkedinUrl,
        @Size(max = 255, message = "GitHub URL should not exceed 255 characters")
        @Pattern(regexp = "^https?://\\S+$", message = "GitHub URL must start with http:// or https://")
        String githubUrl,
        @Size(max = 255, message = "Portfolio URL should not exceed 255 characters")
        @Pattern(regexp = "^https?://\\S+$", message = "Portfolio URL must start with http:// or https://")
        String portfolioUrl
) {
    public CandidateProfileRequest {
        linkedinUrl = normalizeOptionalUrl(linkedinUrl);
        githubUrl = normalizeOptionalUrl(githubUrl);
        portfolioUrl = normalizeOptionalUrl(portfolioUrl);
    }

    private static String normalizeOptionalUrl(String value) {
        if (value == null) {
            return null;
        }
        String trimmed = value.trim();
        return trimmed.isEmpty() ? null : trimmed;
    }
}
