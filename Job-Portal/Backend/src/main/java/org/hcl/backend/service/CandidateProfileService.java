package org.hcl.backend.service;

import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.dto.CandidateProfileSaveResult;

public interface CandidateProfileService {
    CandidateProfileResponse getMyProfile(String email);
    CandidateProfileSaveResult saveMyProfile(String email, CandidateProfileRequest request);
}
