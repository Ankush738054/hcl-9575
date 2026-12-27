package org.hcl.backend.dto;

import java.util.List;

public record RecruiterStatsResponse(
        long totalJobs,
        long openJobs,
        long totalApplications,
        long shortlistedCount,
        List<JobApplicationStat> applicationsPerJob,
        List<ApplicationStatusCount> applicationsByStatus,
        List<DailyApplicationCount> applicationsOverTime
) {
}
