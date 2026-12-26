package org.hcl.backend.service.impl;

import org.hcl.backend.dto.*;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.NotificationType;
import org.hcl.backend.event.ApplicationStatusChangedEvent;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.ApplicationMapper;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.ResumeRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.ApplicationService;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.NotificationService;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Set;

@Service
public class ApplicationServiceImpl implements ApplicationService {
    private final ApplicationRepository applicationRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final ResumeRepository resumeRepository;
    private final FileStorageService fileStorageService;
    private final ApplicationMapper applicationMapper;
    private final NotificationService notificationService;
    private final ApplicationEventPublisher eventPublisher;

    private static final int MAX_NOTIFICATION_MESSAGE_LENGTH = 500;
    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("appliedAt","status");

    public ApplicationServiceImpl(ApplicationRepository applicationRepository,
                                  JobRepository jobRepository,
                                  UserRepository userRepository,
                                  ResumeRepository resumeRepository,
                                  FileStorageService fileStorageService,
                                  ApplicationMapper applicationMapper,
                                  NotificationService notificationService,
                                  ApplicationEventPublisher eventPublisher) {
        this.applicationRepository = applicationRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.resumeRepository = resumeRepository;
        this.fileStorageService = fileStorageService;
        this.applicationMapper = applicationMapper;
        this.notificationService = notificationService;
        this.eventPublisher = eventPublisher;
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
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

    private void validateSort(Pageable pageable){
        for (Sort.Order order: pageable.getSort()){
            if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())){
                throw new BadRequestException("Invalid sort field: " + order.getProperty());
            }
        }
    }

    @Override
    @Transactional
    public ApplicationResponse apply(Long jobId, String email, ApplicationRequest request) {
        User user = findUserByEmail(email);
        Job job = jobRepository.findById(jobId).orElseThrow(()-> new ResourceNotFoundException("Job not found"));
        if (job.getStatus() != JobStatus.OPEN){
            throw new ConflictException("Job is closed");
        }
        if (job.getDeadline() != null && job.getDeadline().isBefore(LocalDate.now())){
            throw new ConflictException("Application deadline has passed");
        }
        if (applicationRepository.existsByJobIdAndCandidateId(jobId, user.getId())){
            throw new ConflictException("You have already applied to this job");
        }
        Resume resume = resumeRepository.findByIdAndCandidateIdAndDeletedFalse(request.resumeId(), user.getId())
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
        Application application = applicationMapper.toEntity(job, user, resume, request);
        application.setStatus(ApplicationStatus.APPLIED);
        application.setAppliedAt(LocalDateTime.now());
        Application saved = applicationRepository.save(application);
        String receivedMessage = truncateMessage(
                displayName(user) + " applied for " + job.getTitle());
        notificationService.create(
                job.getCompany().getRecruiter(),
                NotificationType.APPLICATION_RECEIVED,
                receivedMessage,
                saved.getId()
        );
        return applicationMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<ApplicationResponse> getMyApplications(String email, Pageable pageable) {
        validateSort(pageable);
        User user = findUserByEmail(email);
        Page<Application> applications = applicationRepository.findByCandidateId(user.getId(), pageable);
        Page<ApplicationResponse> applicationResponses = applications.map(application -> applicationMapper.toResponse(application));
        return PageResponse.from(applicationResponses);
    }

    @Override
    @Transactional
    public ApplicationResponse withdraw(Long id, String email) {
        User user = findUserByEmail(email);
        Application application = applicationRepository.findById(id).orElseThrow(()->new ResourceNotFoundException("Application not found"));
        if (!application.getCandidate().getId().equals(user.getId())){
            throw new ForbiddenException("You are not the owner of the application");
        }
        if (!application.getStatus().canTransitionTo(ApplicationStatus.WITHDRAWN)){
            if (application.getStatus() == ApplicationStatus.WITHDRAWN) {
                throw new ConflictException("Application already withdrawn");
            }
            throw new ConflictException(
                    "Application in status " + application.getStatus() + " cannot be withdrawn");
        }
        application.setStatus(ApplicationStatus.WITHDRAWN);
        Application saved = applicationRepository.save(application);
        String withdrawnMessage = truncateMessage(
                displayName(user) + " withdrew their application for " + application.getJob().getTitle());
        notificationService.create(
                application.getJob().getCompany().getRecruiter(),
                NotificationType.APPLICATION_WITHDRAWN,
                withdrawnMessage,
                saved.getId()
        );
        return applicationMapper.toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<RecruiterApplicantResponse> getApplicantForJob(Long jobId, String email, Pageable pageable) {
        validateSort(pageable);
        User user = findUserByEmail(email);
        Job job = jobRepository.findById(jobId).orElseThrow(()-> new ResourceNotFoundException("Job not found"));
        if (!job.getCompany().getRecruiter().getId().equals(user.getId())){
            throw new ForbiddenException("You are not the owner of this job");
        }
        Page<Application> applications = applicationRepository.findByJobId(jobId, pageable);
        Page<RecruiterApplicantResponse> applicationResponses = applications.map(application -> applicationMapper.toApplicantResponse(application));
        return PageResponse.from(applicationResponses);
    }

    @Override
    @Transactional
    public RecruiterApplicantResponse updateStatus(Long id, String email, StatusUpdateRequest request) {
        User user = findUserByEmail(email);
        Application application = applicationRepository.findById(id).orElseThrow(()-> new ResourceNotFoundException("Application not found"));
        if (!application.getJob().getCompany().getRecruiter().getId().equals(user.getId())){
            throw new ForbiddenException("You are not the owner of this application");
        }
        ApplicationStatus newStatus = request.status();
        if (newStatus == ApplicationStatus.WITHDRAWN){
            throw new ConflictException("Only the candidate can withdraw an application");
        }
        if (!application.getStatus().canTransitionTo(newStatus)){
            throw new ConflictException("Cannot change status from " + application.getStatus() + " to " + newStatus);
        }
        ApplicationStatus previousStatus = application.getStatus();
        application.setStatus(newStatus);
        if (request.recruiterNote() != null && !request.recruiterNote().isBlank()){
            application.setRecruiterNote(request.recruiterNote());
        }
        Application saved = applicationRepository.save(application);
        if (previousStatus != newStatus) {
            User candidate = application.getCandidate();
            Job job = application.getJob();
            String statusMessage = truncateMessage(
                    "Your application for " + job.getTitle() + " changed from " + previousStatus + " to " + newStatus);
            notificationService.create(
                    candidate,
                    NotificationType.APPLICATION_STATUS_CHANGED,
                    statusMessage,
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
        return applicationMapper.toApplicantResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeDownload downloadApplicantResume(Long id, String email) {
        User user = findUserByEmail(email);
        Application application = applicationRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Application not found"));
        if (!application.getJob().getCompany().getRecruiter().getId().equals(user.getId())) {
            throw new ForbiddenException("You are not the owner of this application");
        }
        Resume resume = application.getResume();
        if (resume == null) {
            throw new ResourceNotFoundException("Resume not found for this application");
        }
        Resource resource = fileStorageService.load(resume.getStoredFileName());
        return new ResumeDownload(resource, resume.getOriginalFileName(), resume.getContentType());
    }
}
