package org.hcl.backend.dto;

public record CandidateProfileSaveResult(
        CandidateProfileResponse candidateProfile,
        boolean created
) {
}
