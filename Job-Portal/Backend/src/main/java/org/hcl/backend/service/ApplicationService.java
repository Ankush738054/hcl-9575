package org.hcl.backend.service;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.ApplicationResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterApplicantResponse;
import org.springframework.data.domain.Pageable;

public interface ApplicationService {
    ApplicationResponse apply(Long jobId, String email, ApplicationRequest request);
    PageResponse<ApplicationResponse> getMyApplications(String email, Pageable pageable);
    ApplicationResponse withdraw(Long id, String email);
    PageResponse<RecruiterApplicantResponse> getApplicantForJob(Long jobId, String email, Pageable pageable);
}
