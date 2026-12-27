package org.hcl.backend.service.impl;

import org.hcl.backend.dto.ApplicationStatusCount;
import org.hcl.backend.dto.DailyApplicationCount;
import org.hcl.backend.dto.JobApplicationStat;
import org.hcl.backend.dto.RecruiterStatsResponse;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecruiterStatsServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private JobRepository jobRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @InjectMocks
    private RecruiterStatsServiceImpl recruiterStatsService;

    private User buildRecruiter(Long id, String email) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        user.setRole(Role.RECRUITER);
        user.setActive(true);
        return user;
    }

    private Company buildCompany(Long id, User recruiter) {
        Company company = new Company();
        ReflectionTestUtils.setField(company, "id", id);
        company.setName("Company " + id);
        company.setRecruiter(recruiter);
        return company;
    }

    @Test
    void getRecruiterStats_whenUserNotFound_throwsResourceNotFound() {
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> recruiterStatsService.getRecruiterStats("missing@example.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getRecruiterStats_whenNoCompany_returnsZeroFilledStats() {
        User recruiter = buildRecruiter(1L, "recruiter@example.com");
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.empty());

        RecruiterStatsResponse actual = recruiterStatsService.getRecruiterStats("recruiter@example.com");

        assertThat(actual.totalJobs()).isZero();
        assertThat(actual.openJobs()).isZero();
        assertThat(actual.totalApplications()).isZero();
        assertThat(actual.shortlistedCount()).isZero();
        assertThat(actual.applicationsPerJob()).isEmpty();
        assertThat(actual.applicationsByStatus()).hasSize(ApplicationStatus.values().length);
        assertThat(actual.applicationsByStatus()).allMatch(entry -> entry.count() == 0L);
        assertThat(actual.applicationsOverTime()).hasSize(30);
        assertThat(actual.applicationsOverTime()).allMatch(entry -> entry.count() == 0L);
        assertThat(actual.applicationsOverTime().getFirst().date()).isEqualTo(LocalDate.now().minusDays(29));
        assertThat(actual.applicationsOverTime().getLast().date()).isEqualTo(LocalDate.now());
        verifyNoInteractions(jobRepository, applicationRepository);
    }

    @Test
    void getRecruiterStats_whenNoJobs_returnsZeroFilledStats() {
        User recruiter = buildRecruiter(1L, "recruiter@example.com");
        Company company = buildCompany(10L, recruiter);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(company));
        when(jobRepository.findApplicationStatsByCompanyId(10L)).thenReturn(List.of());

        RecruiterStatsResponse actual = recruiterStatsService.getRecruiterStats("recruiter@example.com");

        assertThat(actual.totalJobs()).isZero();
        assertThat(actual.openJobs()).isZero();
        assertThat(actual.totalApplications()).isZero();
        assertThat(actual.shortlistedCount()).isZero();
        assertThat(actual.applicationsPerJob()).isEmpty();
        assertThat(actual.applicationsByStatus()).hasSize(ApplicationStatus.values().length);
        assertThat(actual.applicationsByStatus()).allMatch(entry -> entry.count() == 0L);
        assertThat(actual.applicationsOverTime()).hasSize(30);
        assertThat(actual.applicationsOverTime()).allMatch(entry -> entry.count() == 0L);
        verifyNoInteractions(applicationRepository);
    }

    @Test
    void getRecruiterStats_withJobsAndApplications_returnsCountsAndZeroFillsMissing() {
        User recruiter = buildRecruiter(1L, "owner@example.com");
        Company company = buildCompany(10L, recruiter);
        LocalDate today = LocalDate.now();
        LocalDate fiveDaysAgo = today.minusDays(5);

        List<JobApplicationStat> perJob = List.of(
                new JobApplicationStat(101L, "Backend Engineer", 4L),
                new JobApplicationStat(102L, "QA Engineer", 0L)
        );
        List<ApplicationStatusCount> statusCounts = List.of(
                new ApplicationStatusCount(ApplicationStatus.APPLIED, 2L),
                new ApplicationStatusCount(ApplicationStatus.SHORTLISTED, 2L)
        );
        List<DailyApplicationCount> dailyCounts = List.of(
                new DailyApplicationCount(fiveDaysAgo, 3L),
                new DailyApplicationCount(today, 1L)
        );

        when(userRepository.findByEmail("owner@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(company));
        when(jobRepository.findApplicationStatsByCompanyId(10L)).thenReturn(perJob);
        when(jobRepository.countByCompanyIdAndStatus(10L, JobStatus.OPEN)).thenReturn(1L);
        when(applicationRepository.countByStatusForCompany(10L)).thenReturn(statusCounts);
        when(applicationRepository.countByDateForCompanySince(eq(10L), any(LocalDateTime.class))).thenReturn(dailyCounts);

        RecruiterStatsResponse actual = recruiterStatsService.getRecruiterStats("owner@example.com");

        assertThat(actual.totalJobs()).isEqualTo(2L);
        assertThat(actual.openJobs()).isEqualTo(1L);
        assertThat(actual.totalApplications()).isEqualTo(4L);
        assertThat(actual.shortlistedCount()).isEqualTo(2L);
        assertThat(actual.applicationsPerJob()).containsExactlyElementsOf(perJob);

        assertThat(actual.applicationsByStatus()).hasSize(ApplicationStatus.values().length);
        assertThat(actual.applicationsByStatus())
                .contains(
                        new ApplicationStatusCount(ApplicationStatus.APPLIED, 2L),
                        new ApplicationStatusCount(ApplicationStatus.SHORTLISTED, 2L),
                        new ApplicationStatusCount(ApplicationStatus.UNDER_REVIEW, 0L),
                        new ApplicationStatusCount(ApplicationStatus.INTERVIEW, 0L),
                        new ApplicationStatusCount(ApplicationStatus.OFFERED, 0L),
                        new ApplicationStatusCount(ApplicationStatus.HIRED, 0L),
                        new ApplicationStatusCount(ApplicationStatus.REJECTED, 0L),
                        new ApplicationStatusCount(ApplicationStatus.WITHDRAWN, 0L)
                );

        assertThat(actual.applicationsOverTime()).hasSize(30);
        assertThat(actual.applicationsOverTime())
                .contains(
                        new DailyApplicationCount(fiveDaysAgo, 3L),
                        new DailyApplicationCount(today, 1L),
                        new DailyApplicationCount(today.minusDays(1), 0L)
                );
        assertThat(actual.applicationsOverTime().stream().mapToLong(DailyApplicationCount::count).sum()).isEqualTo(4L);
    }

    @Test
    void getRecruiterStats_scopesQueriesStrictlyToAuthenticatedRecruitersCompany() {
        User recruiterA = buildRecruiter(1L, "recruiter-a@example.com");
        Company companyA = buildCompany(10L, recruiterA);

        when(userRepository.findByEmail("recruiter-a@example.com")).thenReturn(Optional.of(recruiterA));
        when(companyRepository.findByRecruiter(recruiterA)).thenReturn(Optional.of(companyA));
        when(jobRepository.findApplicationStatsByCompanyId(10L))
                .thenReturn(List.of(new JobApplicationStat(101L, "Role A", 1L)));
        when(jobRepository.countByCompanyIdAndStatus(10L, JobStatus.OPEN)).thenReturn(1L);
        when(applicationRepository.countByStatusForCompany(10L))
                .thenReturn(List.of(new ApplicationStatusCount(ApplicationStatus.APPLIED, 1L)));
        when(applicationRepository.countByDateForCompanySince(eq(10L), any(LocalDateTime.class)))
                .thenReturn(List.of());

        recruiterStatsService.getRecruiterStats("recruiter-a@example.com");

        verify(jobRepository).findApplicationStatsByCompanyId(10L);
        verify(jobRepository).countByCompanyIdAndStatus(10L, JobStatus.OPEN);
        verify(applicationRepository).countByStatusForCompany(10L);
        verify(applicationRepository).countByDateForCompanySince(eq(10L), eq(LocalDate.now().minusDays(29).atStartOfDay()));
    }
}
