package org.hcl.backend.dto;

public record CompanyResponse(
        Long id,
        String name,
        String description,
        String website,
        String location,
        String logoUrl,
        String coverUrl
) {
}
