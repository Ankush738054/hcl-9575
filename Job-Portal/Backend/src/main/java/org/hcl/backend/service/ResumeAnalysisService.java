package org.hcl.backend.service;

import org.hcl.backend.dto.ResumeAnalysisRequest;
import org.hcl.backend.dto.ResumeAnalysisResponse;

public interface ResumeAnalysisService {
    ResumeAnalysisResponse analyzeResume(String email, Long resumeId, ResumeAnalysisRequest request);

    ResumeAnalysisResponse getLatestAnalysis(String email, Long resumeId, Long jobId);
}
