package org.hcl.backend.dto;

import java.time.LocalDate;

public record DailyApplicationCount(
        LocalDate date,
        long count
) {
}
