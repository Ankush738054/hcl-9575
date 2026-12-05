package org.hcl.backend.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import org.hcl.backend.enums.Role;


public record RegisterRequest(
        @NotNull(message = "Role is required") Role role,
        @NotBlank(message = "Full name is required")
        @Size(max = 100, message = "Name must not be greater than 100 characters") String fullName,
        @NotBlank(message = "Email is required")
        @Email(message = "Enter Valid Email") String email,
        @NotBlank(message = "Password is required")
        @Size(min = 8, max = 64, message = "Password must be 8-64 character") String password) {
}
