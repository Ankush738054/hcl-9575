package org.hcl.backend.service.impl;

import org.hcl.backend.dto.ApplicationStatusCount;
import org.hcl.backend.dto.DailyApplicationCount;
import org.hcl.backend.dto.JobApplicationStat;
import org.hcl.backend.dto.RecruiterStatsResponse;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.RecruiterStatsService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@Service
public class RecruiterStatsServiceImpl implements RecruiterStatsService {
    private static final int TREND_DAYS = 30;

    private final UserRepository userRepository;
    private final CompanyRepository companyRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;

    public RecruiterStatsServiceImpl(
            UserRepository userRepository,
            CompanyRepository companyRepository,
            JobRepository jobRepository,
            ApplicationRepository applicationRepository) {
        this.userRepository = userRepository;
        this.companyRepository = companyRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public RecruiterStatsResponse getRecruiterStats(String email) {
        User recruiter = userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));

        LocalDate today = LocalDate.now();
        Optional<Company> companyOpt = companyRepository.findByRecruiter(recruiter);
        if (companyOpt.isEmpty()) {
            return buildEmptyStats(today);
        }

        Long companyId = companyOpt.get().getId();
        List<JobApplicationStat> applicationsPerJob = jobRepository.findApplicationStatsByCompanyId(companyId);
        if (applicationsPerJob.isEmpty()) {
            return buildEmptyStats(today);
        }

        long totalJobs = applicationsPerJob.size();
        long openJobs = jobRepository.countByCompanyIdAndStatus(companyId, JobStatus.OPEN);

        List<ApplicationStatusCount> rawStatusCounts = applicationRepository.countByStatusForCompany(companyId);
        Map<ApplicationStatus, Long> statusMap = new EnumMap<>(ApplicationStatus.class);
        long totalApplications = 0L;
        for (ApplicationStatusCount entry : rawStatusCounts) {
            statusMap.put(entry.status(), entry.count());
            totalApplications += entry.count();
        }
        List<ApplicationStatusCount> applicationsByStatus = buildStatusList(statusMap);
        long shortlistedCount = statusMap.getOrDefault(ApplicationStatus.SHORTLISTED, 0L);

        LocalDate startDate = today.minusDays(TREND_DAYS - 1L);
        LocalDateTime startDateTime = startDate.atStartOfDay();
        List<DailyApplicationCount> rawDailyCounts = applicationRepository.countByDateForCompanySince(companyId, startDateTime);
        Map<LocalDate, Long> dailyMap = new HashMap<>();
        for (DailyApplicationCount entry : rawDailyCounts) {
            dailyMap.put(entry.date(), entry.count());
        }
        List<DailyApplicationCount> applicationsOverTime = buildDailyList(startDate, dailyMap);

        return new RecruiterStatsResponse(
                totalJobs,
                openJobs,
                totalApplications,
                shortlistedCount,
                applicationsPerJob,
                applicationsByStatus,
                applicationsOverTime
        );
    }

    private RecruiterStatsResponse buildEmptyStats(LocalDate today) {
        LocalDate startDate = today.minusDays(TREND_DAYS - 1L);
        return new RecruiterStatsResponse(
                0L,
                0L,
                0L,
                0L,
                List.of(),
                buildStatusList(Map.of()),
                buildDailyList(startDate, Map.of())
        );
    }

    private List<ApplicationStatusCount> buildStatusList(Map<ApplicationStatus, Long> statusMap) {
        List<ApplicationStatusCount> result = new ArrayList<>(ApplicationStatus.values().length);
        for (ApplicationStatus status : ApplicationStatus.values()) {
            result.add(new ApplicationStatusCount(status, statusMap.getOrDefault(status, 0L)));
        }
        return result;
    }

    private List<DailyApplicationCount> buildDailyList(LocalDate startDate, Map<LocalDate, Long> dailyMap) {
        List<DailyApplicationCount> result = new ArrayList<>(TREND_DAYS);
        for (int i = 0; i < TREND_DAYS; i++) {
            LocalDate date = startDate.plusDays(i);
            result.add(new DailyApplicationCount(date, dailyMap.getOrDefault(date, 0L)));
        }
        return result;
    }
}
