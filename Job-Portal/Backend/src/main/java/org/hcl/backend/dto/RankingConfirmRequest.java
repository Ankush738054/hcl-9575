package org.hcl.backend.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;

import java.time.LocalDateTime;

public record RankingConfirmRequest(
        @Min(value = 1, message = "topN must be at least 1")
        int topN,
        @NotNull(message = "rankingStartedAt is required")
        LocalDateTime rankingStartedAt,
        boolean dryRun
) {
}
