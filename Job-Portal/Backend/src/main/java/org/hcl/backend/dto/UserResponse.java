package org.hcl.backend.dto;

import org.hcl.backend.enums.Role;

public record UserResponse(
        Long id,
        String fullName,
        String email,
        Role role,
        Boolean active
) {
}
