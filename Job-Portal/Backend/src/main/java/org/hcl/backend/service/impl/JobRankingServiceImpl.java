package org.hcl.backend.service.impl;

import jakarta.annotation.PreDestroy;
import org.hcl.backend.dto.GeminiAnalysisResult;
import org.hcl.backend.dto.JobRankingResponse;
import org.hcl.backend.dto.RankedApplicantItem;
import org.hcl.backend.dto.RankingActionItem;
import org.hcl.backend.dto.RankingConfirmRequest;
import org.hcl.backend.dto.RankingConfirmResponse;
import org.hcl.backend.dto.UnrankedApplicantItem;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.ResumeAnalysis;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.NotificationType;
import org.hcl.backend.enums.RankingState;
import org.hcl.backend.event.ApplicationStatusChangedEvent;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.GeminiException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.ResumeAnalysisRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.GeminiClient;
import org.hcl.backend.service.JobRankingService;
import org.hcl.backend.service.NotificationService;
import org.hcl.backend.service.PdfTextExtractor;
import org.hcl.backend.service.ResumeTextSanitizer;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import java.util.concurrent.Executor;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

@Service
public class JobRankingServiceImpl implements JobRankingService {

    private static final Logger log = LoggerFactory.getLogger(JobRankingServiceImpl.class);

    private static final Set<ApplicationStatus> EXCLUDED_STATUSES = EnumSet.of(
            ApplicationStatus.WITHDRAWN,
            ApplicationStatus.REJECTED,
            ApplicationStatus.HIRED
    );

    private static final int MAX_RETRIES = 2;
    private static final int MAX_NOTIFICATION_MESSAGE_LENGTH = 500;
    private static final long DEFAULT_INTER_CALL_DELAY_MS = 500L;
    private static final long DEFAULT_RETRY_BACKOFF_MS = 1000L;

    private final UserRepository userRepository;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final FileStorageService fileStorageService;
    private final PdfTextExtractor pdfTextExtractor;
    private final GeminiClient geminiClient;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;
    private final Executor executor;
    private final ExecutorService managedExecutor;
    private final long interCallDelayMs;
    private final long retryBackoffMs;

    private final ConcurrentHashMap<Long, JobRankingRun> runs = new ConcurrentHashMap<>();

    @Autowired
    public JobRankingServiceImpl(UserRepository userRepository,
                                 JobRepository jobRepository,
                                 ApplicationRepository applicationRepository,
                                 ResumeAnalysisRepository resumeAnalysisRepository,
                                 FileStorageService fileStorageService,
                                 PdfTextExtractor pdfTextExtractor,
                                 GeminiClient geminiClient,
                                 NotificationService notificationService,
                                 ApplicationEventPublisher eventPublisher) {
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.fileStorageService = fileStorageService;
        this.pdfTextExtractor = pdfTextExtractor;
        this.geminiClient = geminiClient;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
        this.managedExecutor = Executors.newSingleThreadExecutor(r -> {
            Thread t = new Thread(r, "job-ranking-worker");
            t.setDaemon(true);
            return t;
        });
        this.executor = this.managedExecutor;
        this.interCallDelayMs = DEFAULT_INTER_CALL_DELAY_MS;
        this.retryBackoffMs = DEFAULT_RETRY_BACKOFF_MS;
    }

    JobRankingServiceImpl(UserRepository userRepository,
                          JobRepository jobRepository,
                          ApplicationRepository applicationRepository,
                          ResumeAnalysisRepository resumeAnalysisRepository,
                          FileStorageService fileStorageService,
                          PdfTextExtractor pdfTextExtractor,
                          GeminiClient geminiClient,
                          NotificationService notificationService,
                          ApplicationEventPublisher eventPublisher,
                          Executor executor,
                          long interCallDelayMs,
                          long retryBackoffMs) {
        this.userRepository = userRepository;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.fileStorageService = fileStorageService;
        this.pdfTextExtractor = pdfTextExtractor;
        this.geminiClient = geminiClient;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
        this.managedExecutor = null;
        this.executor = executor;
        this.interCallDelayMs = interCallDelayMs;
        this.retryBackoffMs = retryBackoffMs;
    }

    @PreDestroy
    public void shutdown() {
        if (managedExecutor != null) {
            managedExecutor.shutdownNow();
        }
    }

    @Override
    @Transactional(readOnly = true)
    public JobRankingResponse startRanking(String email, Long jobId) {
        User recruiter = findUserByEmail(email);
        Job job = findOwnedJob(jobId, recruiter);

        List<Application> applications = applicationRepository.findByJobId(jobId);
        List<Application> eligible = new ArrayList<>();
        List<UnrankedApplicantItem> excluded = new ArrayList<>();

        for (Application application : applications) {
            String exclusionReason = getExclusionReason(application);
            if (exclusionReason != null) {
                excluded.add(toUnrankedItem(application, exclusionReason));
            } else {
                eligible.add(application);
            }
        }

        JobRankingRun run = runs.compute(jobId, (id, existing) -> {
            if (existing != null && existing.getState() == RankingState.RUNNING) {
                throw new ConflictException("Ranking is already running for this job");
            }
            return new JobRankingRun(jobId, eligible.size(), excluded);
        });

        String jobDescription = formatJobDescription(job);
        LocalDateTime jobUpdatedAt = job.getUpdatedAt();

        executor.execute(() -> processRun(job, jobDescription, jobUpdatedAt, eligible, run));

        return run.toResponse();
    }

    @Override
    @Transactional(readOnly = true)
    public JobRankingResponse getRanking(String email, Long jobId) {
        User recruiter = findUserByEmail(email);
        findOwnedJob(jobId, recruiter);

        JobRankingRun run = runs.get(jobId);
        if (run == null) {
            return new JobRankingResponse(jobId, RankingState.IDLE, 0, 0, 0, null, null, List.of(), List.of());
        }
        return run.toResponse();
    }

    @Override
    @Transactional
    public RankingConfirmResponse confirmRanking(String email, Long jobId, RankingConfirmRequest request) {
        User recruiter = findUserByEmail(email);
        Job job = findOwnedJob(jobId, recruiter);

        JobRankingRun run = runs.get(jobId);
        if (run == null || run.getState() != RankingState.COMPLETED) {
            throw new ConflictException("No completed ranking run found for this job");
        }

        JobRankingResponse snapshot = run.toResponse();
        if (snapshot.startedAt() == null || !snapshot.startedAt().equals(request.rankingStartedAt())) {
            throw new ConflictException("Ranking run does not match the provided startedAt timestamp");
        }

        List<RankingActionItem> shortlisted = new ArrayList<>();
        List<RankingActionItem> rejected = new ArrayList<>();
        List<RankingActionItem> skipped = new ArrayList<>();

        List<RankedApplicantItem> ranked = snapshot.ranked();
        for (int i = 0; i < ranked.size(); i++) {
            RankedApplicantItem item = ranked.get(i);
            boolean isTopN = i < request.topN();

            Application application = applicationRepository.findById(item.applicationId()).orElse(null);
            if (application == null || !application.getJob().getId().equals(jobId)) {
                skipped.add(new RankingActionItem(
                        item.applicationId(), item.candidateName(), item.candidateEmail(),
                        item.score(), null, null, "Application no longer exists"));
                continue;
            }

            ApplicationStatus current = application.getStatus();
            ApplicationStatus target = resolveTargetStatus(current, isTopN);
            if (target == null) {
                skipped.add(new RankingActionItem(
                        application.getId(), item.candidateName(), item.candidateEmail(),
                        item.score(), current, null, "Skipped because current status is " + current));
                continue;
            }

            RankingActionItem action = new RankingActionItem(
                    application.getId(), item.candidateName(), item.candidateEmail(),
                    item.score(), current, target, null);
            if (target == ApplicationStatus.SHORTLISTED) {
                shortlisted.add(action);
            } else {
                rejected.add(action);
            }

            if (!request.dryRun()) {
                applyStatusTransition(application, job, current, target);
            }
        }

        return new RankingConfirmResponse(
                jobId,
                request.topN(),
                request.rankingStartedAt(),
                request.dryRun(),
                shortlisted,
                rejected,
                skipped
        );
    }

    private ApplicationStatus resolveTargetStatus(ApplicationStatus current, boolean isTopN) {
        if (isTopN) {
            if (current == ApplicationStatus.APPLIED
                    && current.canTransitionTo(ApplicationStatus.UNDER_REVIEW)
                    && ApplicationStatus.UNDER_REVIEW.canTransitionTo(ApplicationStatus.SHORTLISTED)) {
                return ApplicationStatus.SHORTLISTED;
            }
            if (current == ApplicationStatus.UNDER_REVIEW
                    && current.canTransitionTo(ApplicationStatus.SHORTLISTED)) {
                return ApplicationStatus.SHORTLISTED;
            }
            return null;
        }

        if ((current == ApplicationStatus.APPLIED || current == ApplicationStatus.UNDER_REVIEW)
                && current.canTransitionTo(ApplicationStatus.REJECTED)) {
            return ApplicationStatus.REJECTED;
        }
        return null;
    }

    private void applyStatusTransition(Application application,
                                       Job job,
                                       ApplicationStatus previousStatus,
                                       ApplicationStatus newStatus) {
        application.setStatus(newStatus);
        Application saved = applicationRepository.save(application);
        User candidate = saved.getCandidate();
        String message = truncateMessage(
                "Your application for " + job.getTitle() + " changed from " + previousStatus + " to " + newStatus);
        notificationService.create(
                candidate,
                NotificationType.APPLICATION_STATUS_CHANGED,
                message,
                saved.getId()
        );
        eventPublisher.publishEvent(new ApplicationStatusChangedEvent(
                saved.getId(),
                candidate.getEmail(),
                displayName(candidate),
                job.getTitle(),
                job.getCompany().getName(),
                previousStatus,
                newStatus
        ));
    }

    private String displayName(User user) {
        return user.getFullName() != null && !user.getFullName().isBlank()
                ? user.getFullName()
                : user.getEmail();
    }

    private String truncateMessage(String message) {
        if (message.length() <= MAX_NOTIFICATION_MESSAGE_LENGTH) {
            return message;
        }
        return message.substring(0, MAX_NOTIFICATION_MESSAGE_LENGTH - 3) + "...";
    }

    private void processRun(Job job,
                            String jobDescription,
                            LocalDateTime jobUpdatedAt,
                            List<Application> eligible,
                            JobRankingRun run) {
        boolean madeRealGeminiCall = false;
        try {
            for (Application application : eligible) {
                try {
                    Resume resume = application.getResume();
                    Optional<ResumeAnalysis> existingOpt =
                            resumeAnalysisRepository.findLatestByResumeIdAndJobId(resume.getId(), job.getId());

                    ResumeAnalysis analysis;
                    if (existingOpt.isPresent() && isUpToDate(existingOpt.get(), jobUpdatedAt)) {
                        analysis = existingOpt.get();
                    } else {
                        if (madeRealGeminiCall) {
                            sleepQuietly(interCallDelayMs);
                        }
                        analysis = analyzeAndSave(job, application, resume, jobDescription);
                        madeRealGeminiCall = true;
                    }

                    run.recordRanked(toRankedItem(application, resume, analysis));
                } catch (Exception ex) {
                    String reason = resolveFailureReason(ex);
                    log.warn("Ranking skipped application {} for job {}: {}",
                            application.getId(), job.getId(), reason);
                    run.recordFailure(toUnrankedItem(application, reason));
                }
            }
        } finally {
            run.markCompleted();
        }
    }

    private ResumeAnalysis analyzeAndSave(Job job,
                                          Application application,
                                          Resume resume,
                                          String jobDescription) {
        User candidate = application.getCandidate();
        Resource pdfResource = fileStorageService.load(resume.getStoredFileName());
        String rawText = pdfTextExtractor.extractText(pdfResource);
        String sanitizedText = ResumeTextSanitizer.sanitize(rawText, candidate.getFullName(), candidate.getEmail());
        if (sanitizedText.isBlank()) {
            throw new BadRequestException("Resume PDF contains no extractable text");
        }

        GeminiAnalysisResult result = callGeminiWithRetry(sanitizedText, jobDescription);

        ResumeAnalysis analysis = new ResumeAnalysis();
        analysis.setResume(resume);
        analysis.setJob(job);
        analysis.setScore(result.score());
        analysis.setStrengths(result.strengths());
        analysis.setMissingSkills(result.missingSkills());
        analysis.setSuggestions(result.suggestions());
        return resumeAnalysisRepository.save(analysis);
    }

    private GeminiAnalysisResult callGeminiWithRetry(String sanitizedText, String jobDescription) {
        int attempt = 0;
        while (true) {
            try {
                return geminiClient.analyzeResume(sanitizedText, jobDescription);
            } catch (GeminiException ex) {
                boolean retryable = ex.getStatus() == HttpStatus.TOO_MANY_REQUESTS
                        || ex.getStatus() == HttpStatus.SERVICE_UNAVAILABLE;
                if (!retryable || attempt >= MAX_RETRIES) {
                    throw ex;
                }
                attempt++;
                sleepQuietly(retryBackoffMs * attempt);
            }
        }
    }

    private void sleepQuietly(long millis) {
        if (millis <= 0) {
            return;
        }
        try {
            Thread.sleep(millis);
        } catch (InterruptedException ex) {
            Thread.currentThread().interrupt();
        }
    }

    private String getExclusionReason(Application application) {
        if (EXCLUDED_STATUSES.contains(application.getStatus())) {
            return "Application status is " + application.getStatus();
        }
        if (!application.isAiConsent()) {
            return "Candidate did not grant AI consent";
        }
        if (application.getResume() == null) {
            return "No resume attached to application";
        }
        return null;
    }

    private boolean isUpToDate(ResumeAnalysis existing, LocalDateTime jobUpdatedAt) {
        if (jobUpdatedAt == null || existing.getCreatedAt() == null) {
            return true;
        }
        return !jobUpdatedAt.isAfter(existing.getCreatedAt());
    }

    private String resolveFailureReason(Exception ex) {
        if (ex instanceof BadRequestException || ex instanceof GeminiException) {
            return ex.getMessage();
        }
        return "Failed to analyze resume";
    }

    private String formatJobDescription(Job job) {
        StringBuilder sb = new StringBuilder();
        if (job.getTitle() != null && !job.getTitle().isBlank()) {
            sb.append("Title: ").append(job.getTitle().trim()).append("\n");
        }
        if (job.getSkillsRequired() != null && !job.getSkillsRequired().isBlank()) {
            sb.append("Skills Required: ").append(job.getSkillsRequired().trim()).append("\n");
        }
        if (job.getDescription() != null && !job.getDescription().isBlank()) {
            sb.append("Description: ").append(job.getDescription().trim());
        }
        return sb.toString().trim();
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    private Job findOwnedJob(Long jobId, User recruiter) {
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (!job.getCompany().getRecruiter().getId().equals(recruiter.getId())) {
            throw new ForbiddenException("You are not the owner of this job");
        }
        return job;
    }

    private RankedApplicantItem toRankedItem(Application application, Resume resume, ResumeAnalysis analysis) {
        User candidate = application.getCandidate();
        return new RankedApplicantItem(
                application.getId(),
                resume.getId(),
                candidate.getFullName(),
                candidate.getEmail(),
                application.getStatus(),
                analysis.getScore(),
                analysis.getStrengths(),
                analysis.getMissingSkills(),
                analysis.getSuggestions(),
                analysis.getCreatedAt()
        );
    }

    private UnrankedApplicantItem toUnrankedItem(Application application, String reason) {
        User candidate = application.getCandidate();
        return new UnrankedApplicantItem(
                application.getId(),
                candidate.getFullName(),
                candidate.getEmail(),
                application.getStatus(),
                reason
        );
    }

    private static final class JobRankingRun {
        private final Long jobId;
        private final int total;
        private final LocalDateTime startedAt;
        private final List<RankedApplicantItem> ranked = new ArrayList<>();
        private final List<UnrankedApplicantItem> notRanked = new ArrayList<>();
        private RankingState state = RankingState.RUNNING;
        private int done;
        private int failed;
        private LocalDateTime finishedAt;

        private JobRankingRun(Long jobId, int total, List<UnrankedApplicantItem> initialUnranked) {
            this.jobId = jobId;
            this.total = total;
            this.startedAt = LocalDateTime.now();
            this.notRanked.addAll(initialUnranked);
        }

        private synchronized RankingState getState() {
            return state;
        }

        private synchronized void recordRanked(RankedApplicantItem item) {
            ranked.add(item);
            done++;
        }

        private synchronized void recordFailure(UnrankedApplicantItem item) {
            notRanked.add(item);
            failed++;
            done++;
        }

        private synchronized void markCompleted() {
            state = RankingState.COMPLETED;
            finishedAt = LocalDateTime.now();
        }

        private synchronized JobRankingResponse toResponse() {
            List<RankedApplicantItem> sortedRanked = new ArrayList<>(ranked);
            sortedRanked.sort(Comparator
                    .comparing(RankedApplicantItem::score, Comparator.nullsLast(Comparator.reverseOrder()))
                    .thenComparing(RankedApplicantItem::applicationId, Comparator.nullsLast(Comparator.naturalOrder())));
            return new JobRankingResponse(
                    jobId,
                    state,
                    total,
                    done,
                    failed,
                    startedAt,
                    finishedAt,
                    List.copyOf(sortedRanked),
                    List.copyOf(notRanked)
            );
        }
    }
}
