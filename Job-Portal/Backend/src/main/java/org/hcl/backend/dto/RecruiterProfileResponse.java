package org.hcl.backend.dto;

public record RecruiterProfileResponse(
        String fullName,
        String email,
        String designation,
        boolean hasPhoto,
        boolean hasCover
) {
}
