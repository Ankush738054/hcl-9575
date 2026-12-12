package org.hcl.backend.dto;

public record CandidateProfileResponse(
        Long id,
        String phone,
        String headline,
        String skills,
        Integer experienceYears,
        String education
) {
}
