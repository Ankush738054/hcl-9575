package org.hcl.backend.service;

import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.dto.CompanySaveResult;

public interface CompanyService {
    CompanyResponse getMyCompany(String email);
    CompanySaveResult saveMyCompany(String email, CompanyRequest request);
}
