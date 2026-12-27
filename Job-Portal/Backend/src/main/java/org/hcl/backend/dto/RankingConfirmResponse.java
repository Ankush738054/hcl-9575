package org.hcl.backend.dto;

import java.time.LocalDateTime;
import java.util.List;

public record RankingConfirmResponse(
        Long jobId,
        int topN,
        LocalDateTime rankingStartedAt,
        boolean dryRun,
        List<RankingActionItem> shortlisted,
        List<RankingActionItem> rejected,
        List<RankingActionItem> skipped
) {
}
