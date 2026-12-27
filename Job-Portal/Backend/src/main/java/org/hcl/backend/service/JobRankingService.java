package org.hcl.backend.service;

import org.hcl.backend.dto.JobRankingResponse;
import org.hcl.backend.dto.RankingConfirmRequest;
import org.hcl.backend.dto.RankingConfirmResponse;

public interface JobRankingService {
    JobRankingResponse startRanking(String email, Long jobId);

    JobRankingResponse getRanking(String email, Long jobId);

    RankingConfirmResponse confirmRanking(String email, Long jobId, RankingConfirmRequest request);
}
