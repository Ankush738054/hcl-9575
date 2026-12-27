package org.hcl.backend.service;

import org.hcl.backend.dto.JobRankingResponse;

public interface JobRankingService {
    JobRankingResponse startRanking(String email, Long jobId);

    JobRankingResponse getRanking(String email, Long jobId);
}
