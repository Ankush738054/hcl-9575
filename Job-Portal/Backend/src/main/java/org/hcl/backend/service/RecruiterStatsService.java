package org.hcl.backend.service;

import org.hcl.backend.dto.RecruiterStatsResponse;

public interface RecruiterStatsService {
    RecruiterStatsResponse getRecruiterStats(String email);
}
