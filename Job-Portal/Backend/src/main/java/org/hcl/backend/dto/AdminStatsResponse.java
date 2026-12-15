package org.hcl.backend.dto;

public record AdminStatsResponse(
        long totalUsers,
        long totalCandidatesUser,
        long totalRecruitersUser,
        long totalAdminsUser,
        long totalJobs,
        long totalOpenJobs,
        long totalClosedJobs,
        long totalApplications
) {
}
