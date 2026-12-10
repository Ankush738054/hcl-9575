package org.hcl.backend.dto;

public record CompanySaveResult(
        CompanyResponse company,
        boolean created
) {
}
