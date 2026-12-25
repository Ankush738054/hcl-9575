package org.hcl.backend.dto;

public record CandidateProfileResponse(
        Long id,
        String phone,
        String headline,
        String skills,
        Integer experienceYears,
        String education,
        String about,
        String location,
        String linkedinUrl,
        String githubUrl,
        String portfolioUrl,
        boolean hasPhoto,
        boolean hasCover
) {
}
