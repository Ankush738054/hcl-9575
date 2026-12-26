package org.hcl.backend.service.impl;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.ApplicationResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterApplicantResponse;
import org.hcl.backend.dto.ResumeDownload;
import org.hcl.backend.dto.StatusUpdateRequest;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.NotificationType;
import org.hcl.backend.enums.Role;
import org.hcl.backend.event.ApplicationStatusChangedEvent;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.ApplicationMapper;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.ResumeRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.NotificationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ApplicationServiceImplTest {

    @Mock
    private ApplicationRepository applicationRepository;

    @Mock
    private JobRepository jobRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private ApplicationMapper applicationMapper;

    @Mock
    private NotificationService notificationService;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    @InjectMocks
    private ApplicationServiceImpl applicationService;

    private User createUser(Long id, String email, Role role) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        user.setRole(role);
        user.setActive(true);
        return user;
    }

    private Job createJob(Long id, JobStatus status, LocalDate deadline, User recruiter) {
        Company company = new Company();
        company.setName("Acme Corp");
        company.setRecruiter(recruiter);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", id);
        job.setTitle("Backend Developer");
        job.setStatus(status);
        job.setDeadline(deadline);
        job.setCompany(company);
        return job;
    }

    private Resume createResume(Long id, User candidate, String originalFileName, String storedFileName, boolean deleted) {
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", id);
        resume.setCandidate(candidate);
        resume.setOriginalFileName(originalFileName);
        resume.setStoredFileName(storedFileName);
        resume.setContentType("application/pdf");
        resume.setDeleted(deleted);
        return resume;
    }

    @Test
    void apply_whenJobIsOpen_returnsAppliedResponse() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Resume resume = createResume(50L, candidate, "cv.pdf", "uuid-50.pdf", false);
        ApplicationRequest request = new ApplicationRequest("Excited to apply", 50L);
        Application application = new Application();
        application.setJob(job);
        application.setCandidate(candidate);
        application.setResume(resume);
        application.setCoverNote("Excited to apply");
        ApplicationResponse expected = new ApplicationResponse(
                100L, 10L, "Backend Developer", "Acme Corp", ApplicationStatus.APPLIED, "Excited to apply", LocalDateTime.now(), 50L, "cv.pdf");
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateId(10L, 1L)).thenReturn(false);
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(50L, 1L)).thenReturn(Optional.of(resume));
        when(applicationMapper.toEntity(job, candidate, resume, request)).thenReturn(application);
        when(applicationRepository.save(application)).thenReturn(application);
        when(applicationMapper.toResponse(application)).thenReturn(expected);

        ApplicationResponse actual = applicationService.apply(10L, "candidate@example.com", request);

        assertThat(actual.status()).isEqualTo(ApplicationStatus.APPLIED);
        assertThat(actual.resumeId()).isEqualTo(50L);
        assertThat(actual.resumeFileName()).isEqualTo("cv.pdf");
        assertThat(application.getStatus()).isEqualTo(ApplicationStatus.APPLIED);
        assertThat(application.getResume()).isEqualTo(resume);
        assertThat(application.getAppliedAt()).isNotNull();
        verify(notificationService).create(
                eq(recruiter),
                eq(NotificationType.APPLICATION_RECEIVED),
                anyString(),
                eq(application.getId())
        );
    }

    @Test
    void apply_whenResumeMissingOrDeletedOrNotOwned_throwsResourceNotFound() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        ApplicationRequest request = new ApplicationRequest("Cover note", 99L);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateId(10L, 1L)).thenReturn(false);
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(99L, 1L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> applicationService.apply(10L, "candidate@example.com", request))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void apply_whenAlreadyApplied_throwsConflict() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        ApplicationRequest request = new ApplicationRequest("Cover note", 50L);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateId(10L, 1L)).thenReturn(true);

        assertThatThrownBy(() -> applicationService.apply(10L, "candidate@example.com", request))
                .isInstanceOf(ConflictException.class);
        verifyNoInteractions(notificationService, eventPublisher);
    }

    @Test
    void apply_whenJobIsClosed_throwsConflict() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.CLOSED, LocalDate.now().plusDays(7), recruiter);
        ApplicationRequest request = new ApplicationRequest("Cover note", 50L);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> applicationService.apply(10L, "candidate@example.com", request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void apply_whenDeadlinePassed_throwsConflict() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().minusDays(1), recruiter);
        ApplicationRequest request = new ApplicationRequest("Cover note", 50L);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> applicationService.apply(10L, "candidate@example.com", request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void apply_whenJobNotFound_throwsResourceNotFound() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        ApplicationRequest request = new ApplicationRequest("Cover note", 50L);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> applicationService.apply(99L, "candidate@example.com", request))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void withdraw_whenOwnerAndApplied_returnsWithdrawnResponse() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setCandidate(candidate);
        application.setJob(job);
        application.setStatus(ApplicationStatus.APPLIED);
        ApplicationResponse expected = new ApplicationResponse(
                100L, 10L, "Backend Developer", "Acme Corp", ApplicationStatus.WITHDRAWN, "Cover note", LocalDateTime.now(), null, null);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);
        when(applicationMapper.toResponse(application)).thenReturn(expected);

        ApplicationResponse actual = applicationService.withdraw(100L, "candidate@example.com");

        assertThat(actual.status()).isEqualTo(ApplicationStatus.WITHDRAWN);
        assertThat(application.getStatus()).isEqualTo(ApplicationStatus.WITHDRAWN);
        verify(notificationService).create(
                eq(recruiter),
                eq(NotificationType.APPLICATION_WITHDRAWN),
                anyString(),
                eq(100L)
        );
    }

    @Test
    void withdraw_whenNotOwner_throwsForbidden() {
        User caller = createUser(1L, "other@example.com", Role.CANDIDATE);
        User owner = createUser(2L, "owner@example.com", Role.CANDIDATE);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setCandidate(owner);
        application.setStatus(ApplicationStatus.APPLIED);
        when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(caller));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.withdraw(100L, "other@example.com"))
                .isInstanceOf(ForbiddenException.class);
        verifyNoInteractions(notificationService, eventPublisher);
    }

    @Test
    void withdraw_whenAlreadyWithdrawn_throwsConflict() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.WITHDRAWN);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.withdraw(100L, "candidate@example.com"))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("already withdrawn");
    }

    @Test
    void withdraw_whenHired_throwsConflict() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.HIRED);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.withdraw(100L, "candidate@example.com"))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("HIRED");
    }

    @Test
    void withdraw_whenRejected_throwsConflict() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.REJECTED);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.withdraw(100L, "candidate@example.com"))
                .isInstanceOf(ConflictException.class)
                .hasMessageContaining("REJECTED");
    }

    @Test
    void withdraw_whenApplicationNotFound_throwsResourceNotFound() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(applicationRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> applicationService.withdraw(999L, "candidate@example.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getApplicantForJob_whenOwner_returnsApplicantsPage() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        Pageable pageable = PageRequest.of(0, 10);
        Page<Application> page = new PageImpl<>(List.of(application), pageable, 1);
        RecruiterApplicantResponse applicantResponse = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.APPLIED, "Cover note", null, LocalDateTime.now(), null, null, false, true);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L, pageable)).thenReturn(page);
        when(applicationMapper.toApplicantResponse(application)).thenReturn(applicantResponse);

        PageResponse<RecruiterApplicantResponse> actual = applicationService.getApplicantForJob(10L, "recruiter@example.com", pageable);

        assertThat(actual.content()).containsExactly(applicantResponse);
        assertThat(actual.totalElements()).isEqualTo(1L);
    }

    @Test
    void getApplicantForJob_whenNotOwner_throwsForbidden() {
        User caller = createUser(1L, "other@example.com", Role.RECRUITER);
        User owner = createUser(2L, "owner@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), owner);
        Pageable pageable = PageRequest.of(0, 10);
        when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(caller));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> applicationService.getApplicantForJob(10L, "other@example.com", pageable))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void updateStatus_whenValidTransition_returnsUpdatedResponse() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        User candidate = createUser(2L, "alice@example.com", Role.CANDIDATE);
        candidate.setFullName("Alice");
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.APPLIED);
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Strong profile");
        RecruiterApplicantResponse expected = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.UNDER_REVIEW, "Cover note", "Strong profile", LocalDateTime.now(), null, null, false, false);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);
        when(applicationMapper.toApplicantResponse(application)).thenReturn(expected);

        RecruiterApplicantResponse actual = applicationService.updateStatus(100L, "recruiter@example.com", request);

        assertThat(actual.status()).isEqualTo(ApplicationStatus.UNDER_REVIEW);
        assertThat(application.getRecruiterNote()).isEqualTo("Strong profile");
        verify(notificationService).create(
                eq(candidate),
                eq(NotificationType.APPLICATION_STATUS_CHANGED),
                anyString(),
                eq(100L)
        );
        ArgumentCaptor<ApplicationStatusChangedEvent> eventCaptor =
                ArgumentCaptor.forClass(ApplicationStatusChangedEvent.class);
        verify(eventPublisher).publishEvent(eventCaptor.capture());
        ApplicationStatusChangedEvent event = eventCaptor.getValue();
        assertThat(event.applicationId()).isEqualTo(100L);
        assertThat(event.candidateEmail()).isEqualTo("alice@example.com");
        assertThat(event.candidateName()).isEqualTo("Alice");
        assertThat(event.jobTitle()).isEqualTo("Backend Developer");
        assertThat(event.companyName()).isEqualTo("Acme Corp");
        assertThat(event.previousStatus()).isEqualTo(ApplicationStatus.APPLIED);
        assertThat(event.newStatus()).isEqualTo(ApplicationStatus.UNDER_REVIEW);
    }

    @Test
    void updateStatus_whenNotOwner_throwsForbidden() {
        User caller = createUser(1L, "other@example.com", Role.RECRUITER);
        User owner = createUser(2L, "owner@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), owner);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setStatus(ApplicationStatus.APPLIED);
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Note");
        when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(caller));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.updateStatus(100L, "other@example.com", request))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void updateStatus_whenInvalidTransition_throwsConflict() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setStatus(ApplicationStatus.APPLIED);
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.HIRED, "Note");
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.updateStatus(100L, "recruiter@example.com", request))
                .isInstanceOf(ConflictException.class);
        verifyNoInteractions(notificationService, eventPublisher);
    }

    @Test
    void updateStatus_whenRecruiterNoteIsNull_keepsPreviousNote() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        User candidate = createUser(2L, "alice@example.com", Role.CANDIDATE);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.APPLIED);
        application.setRecruiterNote("Previous note");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, null);
        RecruiterApplicantResponse expected = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.UNDER_REVIEW, "Cover note", "Previous note", LocalDateTime.now(), null, null, false, false);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));
        lenient().when(applicationRepository.save(application)).thenReturn(application);
        lenient().when(applicationMapper.toApplicantResponse(application)).thenReturn(expected);

        RecruiterApplicantResponse actual = applicationService.updateStatus(100L, "recruiter@example.com", request);

        assertThat(application.getRecruiterNote()).isEqualTo("Previous note");
        assertThat(actual.recruiterNote()).isEqualTo("Previous note");
    }

    @Test
    void updateStatus_whenRecruiterNoteIsBlank_keepsPreviousNote() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        User candidate = createUser(2L, "alice@example.com", Role.CANDIDATE);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.APPLIED);
        application.setRecruiterNote("Previous note");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "   ");
        RecruiterApplicantResponse expected = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.UNDER_REVIEW, "Cover note", "Previous note", LocalDateTime.now(), null, null, false, false);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);
        when(applicationMapper.toApplicantResponse(application)).thenReturn(expected);

        RecruiterApplicantResponse actual = applicationService.updateStatus(100L, "recruiter@example.com", request);

        assertThat(application.getRecruiterNote()).isEqualTo("Previous note");
        assertThat(actual.recruiterNote()).isEqualTo("Previous note");
    }

    @Test
    void updateStatus_whenRecruiterNoteProvided_updatesNote() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        User candidate = createUser(2L, "alice@example.com", Role.CANDIDATE);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.APPLIED);
        application.setRecruiterNote("Previous note");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Updated note");
        RecruiterApplicantResponse expected = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.UNDER_REVIEW, "Cover note", "Updated note", LocalDateTime.now(), null, null, false, false);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));
        when(applicationRepository.save(application)).thenReturn(application);
        when(applicationMapper.toApplicantResponse(application)).thenReturn(expected);

        RecruiterApplicantResponse actual = applicationService.updateStatus(100L, "recruiter@example.com", request);

        assertThat(application.getRecruiterNote()).isEqualTo("Updated note");
        assertThat(actual.recruiterNote()).isEqualTo("Updated note");
    }

    @Test
    void downloadApplicantResume_whenOwnerAndSoftDeletedResume_returnsResource() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        User candidate = createUser(2L, "candidate@example.com", Role.CANDIDATE);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Resume resume = createResume(50L, candidate, "cv.pdf", "uuid-50.pdf", true);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setResume(resume);
        Resource resource = new ByteArrayResource("%PDF-1.4".getBytes());
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));
        when(fileStorageService.load("uuid-50.pdf")).thenReturn(resource);

        ResumeDownload download = applicationService.downloadApplicantResume(100L, "recruiter@example.com");

        assertThat(download.originalFileName()).isEqualTo("cv.pdf");
        assertThat(download.resource()).isEqualTo(resource);
    }

    @Test
    void downloadApplicantResume_whenNotJobOwner_throwsForbidden() {
        User caller = createUser(1L, "other@example.com", Role.RECRUITER);
        User owner = createUser(2L, "owner@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), owner);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(caller));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.downloadApplicantResume(100L, "other@example.com"))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void downloadApplicantResume_whenApplicationHasNoResume_throwsResourceNotFound() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setResume(null);
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.downloadApplicantResume(100L, "recruiter@example.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void apply_whenJobTitleIsVeryLong_truncatesNotificationMessageTo500Chars() {
        User candidate = createUser(1L, "candidate@example.com", Role.CANDIDATE);
        candidate.setFullName("Alice");
        User recruiter = createUser(2L, "recruiter@example.com", Role.RECRUITER);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        job.setTitle("A".repeat(600));
        Resume resume = createResume(50L, candidate, "cv.pdf", "uuid-50.pdf", false);
        ApplicationRequest request = new ApplicationRequest("Cover note", 50L);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 101L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setResume(resume);
        ApplicationResponse expected = new ApplicationResponse(
                101L, 10L, job.getTitle(), "Acme Corp", ApplicationStatus.APPLIED, "Cover note", LocalDateTime.now(), 50L, "cv.pdf");

        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.existsByJobIdAndCandidateId(10L, 1L)).thenReturn(false);
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(50L, 1L)).thenReturn(Optional.of(resume));
        when(applicationMapper.toEntity(job, candidate, resume, request)).thenReturn(application);
        when(applicationRepository.save(application)).thenReturn(application);
        when(applicationMapper.toResponse(application)).thenReturn(expected);

        applicationService.apply(10L, "candidate@example.com", request);

        ArgumentCaptor<String> messageCaptor = ArgumentCaptor.forClass(String.class);
        verify(notificationService).create(
                eq(recruiter),
                eq(NotificationType.APPLICATION_RECEIVED),
                messageCaptor.capture(),
                eq(101L)
        );
        assertThat(messageCaptor.getValue().length()).isLessThanOrEqualTo(500);
        assertThat(messageCaptor.getValue()).endsWith("...");
    }

    @Test
    void updateStatus_whenStatusUnchanged_doesNotNotifyOrPublishEvent() {
        User recruiter = createUser(1L, "recruiter@example.com", Role.RECRUITER);
        User candidate = createUser(2L, "alice@example.com", Role.CANDIDATE);
        Job job = createJob(10L, JobStatus.OPEN, LocalDate.now().plusDays(7), recruiter);
        Application application = new Application();
        ReflectionTestUtils.setField(application, "id", 100L);
        application.setJob(job);
        application.setCandidate(candidate);
        application.setStatus(ApplicationStatus.APPLIED);
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.APPLIED, "Same status");
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(applicationRepository.findById(100L)).thenReturn(Optional.of(application));

        assertThatThrownBy(() -> applicationService.updateStatus(100L, "recruiter@example.com", request))
                .isInstanceOf(ConflictException.class);
        verify(notificationService, never()).create(any(), any(), anyString(), any());
        verify(eventPublisher, never()).publishEvent(any());
    }
}
