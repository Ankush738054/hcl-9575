package org.hcl.backend.service.impl;

import org.hcl.backend.dto.GeminiAnalysisResult;
import org.hcl.backend.dto.JobRankingResponse;
import org.hcl.backend.dto.RankingConfirmRequest;
import org.hcl.backend.dto.RankingConfirmResponse;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.ResumeAnalysis;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.NotificationType;
import org.hcl.backend.enums.RankingState;
import org.hcl.backend.enums.Role;
import org.hcl.backend.event.ApplicationStatusChangedEvent;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.GeminiException;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.ResumeAnalysisRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.GeminiClient;
import org.hcl.backend.service.NotificationService;
import org.hcl.backend.service.PdfTextExtractor;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.Executor;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JobRankingServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private JobRepository jobRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @Mock
    private ResumeAnalysisRepository resumeAnalysisRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private PdfTextExtractor pdfTextExtractor;

    @Mock
    private GeminiClient geminiClient;

    @Mock
    private NotificationService notificationService;

    @Mock
    private ApplicationEventPublisher eventPublisher;

    private JobRankingServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new JobRankingServiceImpl(
                userRepository,
                jobRepository,
                applicationRepository,
                resumeAnalysisRepository,
                fileStorageService,
                pdfTextExtractor,
                geminiClient,
                notificationService,
                eventPublisher,
                Runnable::run,
                0L,
                0L
        );
    }

    private User buildUser(Long id, String email, String name, Role role) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        user.setFullName(name);
        user.setRole(role);
        return user;
    }

    private Job buildJob(Long id, User recruiter, LocalDateTime updatedAt) {
        Company company = new Company();
        company.setName("Acme Corp");
        company.setRecruiter(recruiter);
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", id);
        ReflectionTestUtils.setField(job, "updatedAt", updatedAt);
        job.setCompany(company);
        job.setTitle("Backend Engineer");
        job.setSkillsRequired("Java, Spring Boot");
        job.setDescription("Build APIs");
        return job;
    }

    private Resume buildResume(Long id, User candidate, String storedFileName, boolean deleted) {
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", id);
        resume.setCandidate(candidate);
        resume.setStoredFileName(storedFileName);
        resume.setDeleted(deleted);
        return resume;
    }

    private Application buildApp(Long id, Job job, User candidate, Resume resume, ApplicationStatus status, boolean aiConsent) {
        Application app = new Application();
        ReflectionTestUtils.setField(app, "id", id);
        app.setJob(job);
        app.setCandidate(candidate);
        app.setResume(resume);
        app.setStatus(status);
        app.setAiConsent(aiConsent);
        return app;
    }

    private ResumeAnalysis buildAnalysis(Long id, Resume resume, Job job, int score, LocalDateTime createdAt) {
        ResumeAnalysis analysis = new ResumeAnalysis();
        ReflectionTestUtils.setField(analysis, "id", id);
        ReflectionTestUtils.setField(analysis, "createdAt", createdAt);
        analysis.setResume(resume);
        analysis.setJob(job);
        analysis.setScore(score);
        analysis.setStrengths("Strong backend");
        analysis.setMissingSkills("None");
        analysis.setSuggestions("Keep concise");
        return analysis;
    }

    @Test
    void getRanking_beforeAnyRun_returnsIdleState() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        Job job = buildJob(10L, recruiter, LocalDateTime.now());
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        JobRankingResponse response = service.getRanking("recruiter@example.com", 10L);

        assertThat(response.state()).isEqualTo(RankingState.IDLE);
        assertThat(response.total()).isZero();
        assertThat(response.done()).isZero();
        assertThat(response.failed()).isZero();
        assertThat(response.ranked()).isEmpty();
        assertThat(response.notRanked()).isEmpty();
    }

    @Test
    void startRanking_whenNotOwner_throwsForbidden() {
        User owner = buildUser(1L, "owner@example.com", "Owner", Role.RECRUITER);
        User other = buildUser(2L, "other@example.com", "Other", Role.RECRUITER);
        Job job = buildJob(10L, owner, LocalDateTime.now());
        when(userRepository.findByEmail("other@example.com")).thenReturn(Optional.of(other));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> service.startRanking("other@example.com", 10L))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void startRanking_whenAlreadyRunning_throwsConflict() throws InterruptedException {
        CountDownLatch gate = new CountDownLatch(1);
        Executor blockingExecutor = task -> {
            Thread t = new Thread(() -> {
                try {
                    gate.await();
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
                task.run();
            });
            t.setDaemon(true);
            t.start();
        };

        JobRankingServiceImpl asyncService = new JobRankingServiceImpl(
                userRepository, jobRepository, applicationRepository, resumeAnalysisRepository,
                fileStorageService, pdfTextExtractor, geminiClient, notificationService, eventPublisher,
                blockingExecutor, 0L, 0L);

        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        Job job = buildJob(10L, recruiter, LocalDateTime.now());
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L)).thenReturn(List.of());

        try {
            JobRankingResponse first = asyncService.startRanking("recruiter@example.com", 10L);
            assertThat(first.state()).isEqualTo(RankingState.RUNNING);

            assertThatThrownBy(() -> asyncService.startRanking("recruiter@example.com", 10L))
                    .isInstanceOf(ConflictException.class);
        } finally {
            gate.countDown();
        }
    }

    @Test
    void startRanking_filtersIneligibleUsesSoftDeletedResumeReusesSavedAndSortsDescending() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        LocalDateTime jobTime = LocalDateTime.of(2026, 1, 1, 10, 0);
        Job job = buildJob(10L, recruiter, jobTime);

        User c1 = buildUser(11L, "c1@example.com", "Alice One", Role.CANDIDATE);
        User c2 = buildUser(12L, "c2@example.com", "Bob Two", Role.CANDIDATE);
        User c3 = buildUser(13L, "c3@example.com", "Carol Three", Role.CANDIDATE);
        User c4 = buildUser(14L, "c4@example.com", "Dave Four", Role.CANDIDATE);
        User c5 = buildUser(15L, "c5@example.com", "Eve Five", Role.CANDIDATE);

        Resume r1 = buildResume(101L, c1, "r1.pdf", true);   // soft deleted, should still be analyzed!
        Resume r2 = buildResume(102L, c2, "r2.pdf", false);  // has saved analysis
        Resume r3 = buildResume(103L, c3, "r3.pdf", false);  // no consent

        Application a1 = buildApp(1L, job, c1, r1, ApplicationStatus.APPLIED, true);
        Application a2 = buildApp(2L, job, c2, r2, ApplicationStatus.UNDER_REVIEW, true);
        Application a3 = buildApp(3L, job, c3, r3, ApplicationStatus.APPLIED, false);
        Application a4 = buildApp(4L, job, c4, null, ApplicationStatus.REJECTED, true);
        Application a5 = buildApp(5L, job, c5, null, ApplicationStatus.WITHDRAWN, true);

        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L)).thenReturn(List.of(a1, a2, a3, a4, a5));

        Resource pdf1 = new ByteArrayResource(new byte[]{1, 2, 3});
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(101L, 10L)).thenReturn(Optional.empty());
        when(fileStorageService.load("r1.pdf")).thenReturn(pdf1);
        when(pdfTextExtractor.extractText(pdf1)).thenReturn("Java Spring Boot microservices");
        when(geminiClient.analyzeResume(any(), any()))
                .thenReturn(new GeminiAnalysisResult(92, "Great match", "None", "Ready"));
        when(resumeAnalysisRepository.save(any(ResumeAnalysis.class))).thenAnswer(inv -> {
            ResumeAnalysis saved = inv.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 501L);
            ReflectionTestUtils.setField(saved, "createdAt", jobTime.plusHours(1));
            return saved;
        });

        ResumeAnalysis savedForR2 = buildAnalysis(502L, r2, job, 74, jobTime.plusMinutes(30));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(102L, 10L)).thenReturn(Optional.of(savedForR2));

        service.startRanking("recruiter@example.com", 10L);
        JobRankingResponse result = service.getRanking("recruiter@example.com", 10L);

        assertThat(result.state()).isEqualTo(RankingState.COMPLETED);
        assertThat(result.total()).isEqualTo(2);
        assertThat(result.done()).isEqualTo(2);
        assertThat(result.failed()).isZero();
        assertThat(result.ranked()).hasSize(2);
        assertThat(result.ranked().get(0).applicationId()).isEqualTo(1L);
        assertThat(result.ranked().get(0).score()).isEqualTo(92);
        assertThat(result.ranked().get(1).applicationId()).isEqualTo(2L);
        assertThat(result.ranked().get(1).score()).isEqualTo(74);
        assertThat(result.notRanked()).hasSize(3);

        // Verify Gemini called only once (reused saved analysis for r2)
        verify(geminiClient, times(1)).analyzeResume(any(), any());
        // Verify no application statuses were mutated
        assertThat(a1.getStatus()).isEqualTo(ApplicationStatus.APPLIED);
        assertThat(a2.getStatus()).isEqualTo(ApplicationStatus.UNDER_REVIEW);
    }

    @Test
    void startRanking_retries503DoesNotRetry429AndContinuesAfterFailure() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        Job job = buildJob(10L, recruiter, LocalDateTime.of(2026, 1, 1, 10, 0));

        User c1 = buildUser(11L, "c1@example.com", "Alice", Role.CANDIDATE);
        User c2 = buildUser(12L, "c2@example.com", "Bob", Role.CANDIDATE);
        Resume r1 = buildResume(101L, c1, "r1.pdf", false);
        Resume r2 = buildResume(102L, c2, "r2.pdf", false);
        Application a1 = buildApp(1L, job, c1, r1, ApplicationStatus.APPLIED, true);
        Application a2 = buildApp(2L, job, c2, r2, ApplicationStatus.APPLIED, true);

        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L)).thenReturn(List.of(a1, a2));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(any(), eq(10L))).thenReturn(Optional.empty());

        Resource pdf1 = new ByteArrayResource(new byte[]{1});
        Resource pdf2 = new ByteArrayResource(new byte[]{2});
        when(fileStorageService.load("r1.pdf")).thenReturn(pdf1);
        when(fileStorageService.load("r2.pdf")).thenReturn(pdf2);
        when(pdfTextExtractor.extractText(pdf1)).thenReturn("Java developer");
        when(pdfTextExtractor.extractText(pdf2)).thenReturn("Spring Boot Java developer");
        when(geminiClient.analyzeResume(any(), any()))
                // First applicant hits 429 -> must NOT be retried (fails immediately)
                .thenThrow(new GeminiException(HttpStatus.TOO_MANY_REQUESTS, "rate limit"))
                // Second applicant hits 503 twice -> retried and succeeds on 3rd attempt
                .thenThrow(new GeminiException(HttpStatus.SERVICE_UNAVAILABLE, "unavailable"))
                .thenThrow(new GeminiException(HttpStatus.SERVICE_UNAVAILABLE, "unavailable"))
                .thenReturn(new GeminiAnalysisResult(81, "Solid Java", "Docker", "Add Docker"));
        when(resumeAnalysisRepository.save(any(ResumeAnalysis.class))).thenAnswer(inv -> {
            ResumeAnalysis saved = inv.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 600L);
            ReflectionTestUtils.setField(saved, "createdAt", LocalDateTime.now());
            return saved;
        });

        service.startRanking("recruiter@example.com", 10L);
        JobRankingResponse result = service.getRanking("recruiter@example.com", 10L);

        assertThat(result.state()).isEqualTo(RankingState.COMPLETED);
        assertThat(result.total()).isEqualTo(2);
        assertThat(result.done()).isEqualTo(2);
        assertThat(result.failed()).isEqualTo(1);
        assertThat(result.ranked()).hasSize(1);
        assertThat(result.ranked().get(0).applicationId()).isEqualTo(2L);
        assertThat(result.ranked().get(0).score()).isEqualTo(81);
        assertThat(result.notRanked()).hasSize(1);
        assertThat(result.notRanked().get(0).applicationId()).isEqualTo(1L);
        verify(geminiClient, times(4)).analyzeResume(any(), any());
    }

    @Test
    void confirmRanking_withoutCompletedRun_throwsConflict() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        Job job = buildJob(10L, recruiter, LocalDateTime.now());
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        RankingConfirmRequest req = new RankingConfirmRequest(1, LocalDateTime.now(), true);
        assertThatThrownBy(() -> service.confirmRanking("recruiter@example.com", 10L, req))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void confirmRanking_withMismatchedStartedAt_throwsConflict() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        Job job = buildJob(10L, recruiter, LocalDateTime.of(2026, 1, 1, 10, 0));
        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L)).thenReturn(List.of());

        service.startRanking("recruiter@example.com", 10L);
        RankingConfirmRequest req = new RankingConfirmRequest(1, LocalDateTime.of(2020, 1, 1, 0, 0), false);

        assertThatThrownBy(() -> service.confirmRanking("recruiter@example.com", 10L, req))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void confirmRanking_dryRunReturnsPlannedChangesWithoutModifyingOrNotifying() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        LocalDateTime jobTime = LocalDateTime.of(2026, 1, 1, 10, 0);
        Job job = buildJob(10L, recruiter, jobTime);

        User c1 = buildUser(11L, "c1@example.com", "Alice", Role.CANDIDATE);
        User c2 = buildUser(12L, "c2@example.com", "Bob", Role.CANDIDATE);
        Resume r1 = buildResume(101L, c1, "r1.pdf", false);
        Resume r2 = buildResume(102L, c2, "r2.pdf", false);
        Application a1 = buildApp(1L, job, c1, r1, ApplicationStatus.APPLIED, true);
        Application a2 = buildApp(2L, job, c2, r2, ApplicationStatus.UNDER_REVIEW, true);

        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L)).thenReturn(List.of(a1, a2));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(101L, 10L))
                .thenReturn(Optional.of(buildAnalysis(1L, r1, job, 90, jobTime.plusMinutes(1))));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(102L, 10L))
                .thenReturn(Optional.of(buildAnalysis(2L, r2, job, 60, jobTime.plusMinutes(1))));

        JobRankingResponse started = service.startRanking("recruiter@example.com", 10L);
        when(applicationRepository.findById(1L)).thenReturn(Optional.of(a1));
        when(applicationRepository.findById(2L)).thenReturn(Optional.of(a2));

        RankingConfirmResponse confirm = service.confirmRanking(
                "recruiter@example.com", 10L, new RankingConfirmRequest(1, started.startedAt(), true));

        assertThat(confirm.dryRun()).isTrue();
        assertThat(confirm.shortlisted()).hasSize(1);
        assertThat(confirm.shortlisted().get(0).applicationId()).isEqualTo(1L);
        assertThat(confirm.rejected()).hasSize(1);
        assertThat(confirm.rejected().get(0).applicationId()).isEqualTo(2L);
        assertThat(a1.getStatus()).isEqualTo(ApplicationStatus.APPLIED);
        assertThat(a2.getStatus()).isEqualTo(ApplicationStatus.UNDER_REVIEW);
        verify(applicationRepository, never()).save(any());
        verifyNoInteractions(notificationService, eventPublisher);
    }

    @Test
    void confirmRanking_realRunUpdatesEligibleAndSkipsProtectedStatusesAndNotRanked() {
        User recruiter = buildUser(1L, "recruiter@example.com", "Rec", Role.RECRUITER);
        LocalDateTime jobTime = LocalDateTime.of(2026, 1, 1, 10, 0);
        Job job = buildJob(10L, recruiter, jobTime);

        User c1 = buildUser(11L, "c1@example.com", "Alice", Role.CANDIDATE);
        User c2 = buildUser(12L, "c2@example.com", "Bob", Role.CANDIDATE);
        User c3 = buildUser(13L, "c3@example.com", "Carol", Role.CANDIDATE);
        User c4 = buildUser(14L, "c4@example.com", "Dave", Role.CANDIDATE);
        Resume r1 = buildResume(101L, c1, "r1.pdf", false);
        Resume r2 = buildResume(102L, c2, "r2.pdf", false);
        Resume r3 = buildResume(103L, c3, "r3.pdf", false);
        Resume r4 = buildResume(104L, c4, "r4.pdf", false);

        Application a1 = buildApp(1L, job, c1, r1, ApplicationStatus.APPLIED, true);
        Application a2 = buildApp(2L, job, c2, r2, ApplicationStatus.UNDER_REVIEW, true);
        Application a3 = buildApp(3L, job, c3, r3, ApplicationStatus.INTERVIEW, true);
        Application a4 = buildApp(4L, job, c4, r4, ApplicationStatus.APPLIED, false); // notRanked

        when(userRepository.findByEmail("recruiter@example.com")).thenReturn(Optional.of(recruiter));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(applicationRepository.findByJobId(10L)).thenReturn(List.of(a1, a2, a3, a4));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(101L, 10L))
                .thenReturn(Optional.of(buildAnalysis(1L, r1, job, 95, jobTime.plusMinutes(1))));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(102L, 10L))
                .thenReturn(Optional.of(buildAnalysis(2L, r2, job, 70, jobTime.plusMinutes(1))));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(103L, 10L))
                .thenReturn(Optional.of(buildAnalysis(3L, r3, job, 50, jobTime.plusMinutes(1))));

        JobRankingResponse started = service.startRanking("recruiter@example.com", 10L);
        when(applicationRepository.findById(1L)).thenReturn(Optional.of(a1));
        when(applicationRepository.findById(2L)).thenReturn(Optional.of(a2));
        when(applicationRepository.findById(3L)).thenReturn(Optional.of(a3));
        when(applicationRepository.save(any(Application.class))).thenAnswer(inv -> inv.getArgument(0));

        RankingConfirmResponse confirm = service.confirmRanking(
                "recruiter@example.com", 10L, new RankingConfirmRequest(1, started.startedAt(), false));

        assertThat(confirm.dryRun()).isFalse();
        assertThat(confirm.shortlisted()).extracting("applicationId").containsExactly(1L);
        assertThat(confirm.rejected()).extracting("applicationId").containsExactly(2L);
        assertThat(confirm.skipped()).extracting("applicationId").containsExactly(3L);
        assertThat(a1.getStatus()).isEqualTo(ApplicationStatus.SHORTLISTED);
        assertThat(a2.getStatus()).isEqualTo(ApplicationStatus.REJECTED);
        assertThat(a3.getStatus()).isEqualTo(ApplicationStatus.INTERVIEW);
        assertThat(a4.getStatus()).isEqualTo(ApplicationStatus.APPLIED);

        verify(notificationService, times(2)).create(any(), eq(NotificationType.APPLICATION_STATUS_CHANGED), anyString(), any());
        verify(eventPublisher, times(2)).publishEvent(any(ApplicationStatusChangedEvent.class));
        verify(applicationRepository, never()).findById(4L);
    }
}
