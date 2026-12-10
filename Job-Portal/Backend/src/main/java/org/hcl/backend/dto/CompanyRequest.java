package org.hcl.backend.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record CompanyRequest(
        @NotBlank(message = "Name is required")
        @Size(max = 150, message = "Name must not be greater than 150 character")
        String name,
        @Size(max = 2000, message = "Description must not be greater than 2000 character")
        String description,
        @Size(max = 1000, message = "link should not be greater than 1000 character")
        String website,
        @Size(max = 150, message = "Location must not be greater than 150 character")
        String location
) {
}
