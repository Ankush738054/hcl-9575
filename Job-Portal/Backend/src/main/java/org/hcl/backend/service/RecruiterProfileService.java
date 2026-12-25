package org.hcl.backend.service;

import org.hcl.backend.dto.RecruiterProfileRequest;
import org.hcl.backend.dto.RecruiterProfileResponse;

public interface RecruiterProfileService {
    RecruiterProfileResponse getMyProfile(String email);

    RecruiterProfileResponse updateMyProfile(String email, RecruiterProfileRequest request);
}
