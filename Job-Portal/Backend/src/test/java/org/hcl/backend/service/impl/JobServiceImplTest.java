package org.hcl.backend.service.impl;

import org.hcl.backend.dto.JobApplicationCount;
import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterJobResponse;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.JobMapper;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JobServiceImplTest {

    @Mock
    private JobRepository jobRepository;

    @Mock
    private CompanyRepository companyRepository;

    @Mock
    private JobMapper jobMapper;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @InjectMocks
    private JobServiceImpl jobService;

    private User createRecruiter(String email) {
        User user = new User();
        user.setEmail(email);
        user.setRole(Role.RECRUITER);
        user.setActive(true);
        return user;
    }

    private Company createCompany(User recruiter) {
        Company company = new Company();
        ReflectionTestUtils.setField(company, "id", 5L);
        company.setName("Acme Corp");
        company.setRecruiter(recruiter);
        return company;
    }

    private JobRequest createJobRequest(BigDecimal salaryMin, BigDecimal salaryMax, LocalDate deadline) {
        return new JobRequest(
                "Java Engineer",
                "Spring Boot backend role",
                "Bangalore",
                JobType.FULL_TIME,
                salaryMin,
                salaryMax,
                3,
                "Java, Spring Boot",
                deadline
        );
    }

    @Test
    void createJob_whenValidRequest_returnsJobResponse() {
        User recruiter = createRecruiter("recruiter@example.com");
        Company company = createCompany(recruiter);
        LocalDate deadline = LocalDate.now().plusDays(14);
        JobRequest request = createJobRequest(new BigDecimal("50000"), new BigDecimal("90000"), deadline);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setTitle("Java Engineer");
        JobResponse expected = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                3, "Java, Spring Boot", deadline, JobStatus.OPEN, "Acme Corp", 5L, null, LocalDateTime.now());
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(company));
        when(jobMapper.toEntity(request, company)).thenReturn(job);
        when(jobRepository.save(job)).thenReturn(job);
        when(jobMapper.toResponse(job)).thenReturn(expected);

        JobResponse actual = jobService.createJob("recruiter@example.com", request);

        assertThat(actual).isEqualTo(expected);
    }

    @Test
    void createJob_whenSalaryMinGreaterThanSalaryMax_throwsBadRequest() {
        User recruiter = createRecruiter("recruiter@example.com");
        Company company = createCompany(recruiter);
        JobRequest request = createJobRequest(new BigDecimal("120000"), new BigDecimal("80000"), LocalDate.now().plusDays(14));
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(company));

        assertThatThrownBy(() -> jobService.createJob("recruiter@example.com", request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void createJob_whenDeadlineInPast_throwsBadRequest() {
        User recruiter = createRecruiter("recruiter@example.com");
        Company company = createCompany(recruiter);
        JobRequest request = createJobRequest(new BigDecimal("50000"), new BigDecimal("90000"), LocalDate.now().minusDays(1));
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(company));

        assertThatThrownBy(() -> jobService.createJob("recruiter@example.com", request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void updateJob_whenValidRequest_returnsUpdatedJobResponse() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        LocalDate deadline = LocalDate.now().plusDays(20);
        JobRequest request = createJobRequest(new BigDecimal("60000"), new BigDecimal("100000"), deadline);
        JobResponse expected = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("60000"), new BigDecimal("100000"),
                3, "Java, Spring Boot", deadline, JobStatus.OPEN, "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(jobMapper.toResponse(job)).thenReturn(expected);

        JobResponse actual = jobService.updateJob(10L, "owner@example.com", request);

        verify(jobMapper).updateEntity(job, request);
        assertThat(actual).isEqualTo(expected);
    }

    @Test
    void updateJob_whenOwnerEmailDiffersOnlyInCase_succeeds() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        LocalDate deadline = LocalDate.now().plusDays(20);
        JobRequest request = createJobRequest(new BigDecimal("60000"), new BigDecimal("100000"), deadline);
        JobResponse expected = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("60000"), new BigDecimal("100000"),
                3, "Java, Spring Boot", deadline, JobStatus.OPEN, "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(jobMapper.toResponse(job)).thenReturn(expected);

        JobResponse actual = jobService.updateJob(10L, "OWNER@example.com", request);

        verify(jobMapper).updateEntity(job, request);
        assertThat(actual).isEqualTo(expected);
    }

    @Test
    void updateJob_whenDeadlineInPast_throwsBadRequest() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        JobRequest request = createJobRequest(new BigDecimal("50000"), new BigDecimal("90000"), LocalDate.now().minusDays(1));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> jobService.updateJob(10L, "owner@example.com", request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void updateJob_whenSalaryMinGreaterThanSalaryMax_throwsBadRequest() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        JobRequest request = createJobRequest(new BigDecimal("120000"), new BigDecimal("80000"), LocalDate.now().plusDays(10));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> jobService.updateJob(10L, "owner@example.com", request))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void updateJob_whenNotOwner_throwsForbidden() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        JobRequest request = createJobRequest(new BigDecimal("50000"), new BigDecimal("90000"), LocalDate.now().plusDays(10));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> jobService.updateJob(10L, "other@example.com", request))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void updateJob_whenJobClosed_throwsConflict() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.CLOSED);
        JobRequest request = createJobRequest(new BigDecimal("50000"), new BigDecimal("90000"), LocalDate.now().plusDays(10));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> jobService.updateJob(10L, "owner@example.com", request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void closeJob_whenOwnerAndOpen_setsStatusClosed() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        JobResponse expected = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                3, "Java, Spring Boot", LocalDate.now().plusDays(10), JobStatus.CLOSED, "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(jobMapper.toResponse(job)).thenReturn(expected);

        JobResponse actual = jobService.closeJob(10L, "owner@example.com", Role.RECRUITER);

        assertThat(actual.status()).isEqualTo(JobStatus.CLOSED);
        assertThat(job.getStatus()).isEqualTo(JobStatus.CLOSED);
    }

    @Test
    void closeJob_whenOwnerEmailDiffersOnlyInCase_succeeds() {
        User owner = createRecruiter("owner@example.com");
        Company company = createCompany(owner);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        job.setCompany(company);
        job.setStatus(JobStatus.OPEN);
        JobResponse expected = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                3, "Java, Spring Boot", LocalDate.now().plusDays(10), JobStatus.CLOSED, "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(jobMapper.toResponse(job)).thenReturn(expected);

        JobResponse actual = jobService.closeJob(10L, "OWNER@example.com", Role.RECRUITER);

        assertThat(actual).isEqualTo(expected);
        assertThat(job.getStatus()).isEqualTo(JobStatus.CLOSED);
    }

    @Test
    void getJobById_whenNotFound_throwsResourceNotFound() {
        when(jobRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> jobService.getJobById(99L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void searchJobs_whenKeywordAndLocationProvided_returnsFilteredPage() {
        Pageable pageable = PageRequest.of(0, 10, Sort.by("createdAt").descending());
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        Page<Job> jobPage = new PageImpl<>(List.of(job), pageable, 1);
        JobResponse jobResponse = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                3, "Java, Spring Boot", LocalDate.now().plusDays(10), JobStatus.OPEN, "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobRepository.searchOpenJobs("java", "bangalore", JobType.FULL_TIME, JobStatus.OPEN, pageable))
                .thenReturn(jobPage);
        when(jobMapper.toResponse(job)).thenReturn(jobResponse);

        PageResponse<JobResponse> actual = jobService.searchJobs(" java ", " bangalore ", JobType.FULL_TIME, pageable);

        assertThat(actual.content()).containsExactly(jobResponse);
        assertThat(actual.page()).isEqualTo(0);
        assertThat(actual.size()).isEqualTo(10);
        assertThat(actual.totalElements()).isEqualTo(1L);
    }

    @Test
    void searchJobs_whenInvalidSortField_throwsBadRequest() {
        Pageable pageable = PageRequest.of(0, 10, Sort.by("unknownField"));

        assertThatThrownBy(() -> jobService.searchJobs("java", "bangalore", JobType.FULL_TIME, pageable))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void getRecruiterJobs_whenValid_returnsJobsWithApplicationCounts() {
        User recruiter = createRecruiter("recruiter@example.com");
        Company company = createCompany(recruiter);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", 10L);
        Pageable pageable = PageRequest.of(0, 10);
        Page<Job> jobPage = new PageImpl<>(List.of(job), pageable, 1);
        JobResponse jobResponse = new JobResponse(
                10L, "Java Engineer", "Spring Boot backend role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                3, "Java, Spring Boot", LocalDate.now().plusDays(10), JobStatus.OPEN, "Acme Corp", 5L, null, LocalDateTime.now());
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(companyRepository.findByRecruiter(recruiter)).thenReturn(Optional.of(company));
        when(jobRepository.findByCompany(company, pageable)).thenReturn(jobPage);
        when(applicationRepository.countByJobIds(List.of(10L))).thenReturn(List.of(new JobApplicationCount(10L, 4L)));
        when(jobMapper.toResponse(job)).thenReturn(jobResponse);

        PageResponse<RecruiterJobResponse> actual = jobService.getRecruiterJobs("recruiter@example.com", pageable);

        assertThat(actual.content()).hasSize(1);
        assertThat(actual.content().get(0).job()).isEqualTo(jobResponse);
        assertThat(actual.content().get(0).applicationCount()).isEqualTo(4L);
    }
}
