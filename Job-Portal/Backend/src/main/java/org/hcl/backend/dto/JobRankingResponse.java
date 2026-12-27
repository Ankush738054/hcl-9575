package org.hcl.backend.dto;

import org.hcl.backend.enums.RankingState;

import java.time.LocalDateTime;
import java.util.List;

public record JobRankingResponse(
        Long jobId,
        RankingState state,
        int total,
        int done,
        int failed,
        LocalDateTime startedAt,
        LocalDateTime finishedAt,
        List<RankedApplicantItem> ranked,
        List<UnrankedApplicantItem> notRanked
) {
}
