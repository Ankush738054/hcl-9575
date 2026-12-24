package org.hcl.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record ResetPasswordRequest(
        @NotBlank(message = "Reset token is required")
        String token,
        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 64, message = "Password must be 8-64 character")
        String newPassword
) {
}
