package org.hcl.backend.service.impl;

import org.hcl.backend.dto.GeminiAnalysisResult;
import org.hcl.backend.dto.ResumeAnalysisRequest;
import org.hcl.backend.dto.ResumeAnalysisResponse;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.ResumeAnalysis;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.ResumeAnalysisRepository;
import org.hcl.backend.repository.ResumeRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.FileStorageService;
import org.hcl.backend.service.GeminiClient;
import org.hcl.backend.service.PdfTextExtractor;
import org.hcl.backend.service.ResumeAnalysisService;
import org.hcl.backend.service.ResumeTextSanitizer;
import org.springframework.core.io.Resource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class ResumeAnalysisServiceImpl implements ResumeAnalysisService {

    private final UserRepository userRepository;
    private final ResumeRepository resumeRepository;
    private final JobRepository jobRepository;
    private final ResumeAnalysisRepository resumeAnalysisRepository;
    private final FileStorageService fileStorageService;
    private final PdfTextExtractor pdfTextExtractor;
    private final GeminiClient geminiClient;

    public ResumeAnalysisServiceImpl(UserRepository userRepository,
                                     ResumeRepository resumeRepository,
                                     JobRepository jobRepository,
                                     ResumeAnalysisRepository resumeAnalysisRepository,
                                     FileStorageService fileStorageService,
                                     PdfTextExtractor pdfTextExtractor,
                                     GeminiClient geminiClient) {
        this.userRepository = userRepository;
        this.resumeRepository = resumeRepository;
        this.jobRepository = jobRepository;
        this.resumeAnalysisRepository = resumeAnalysisRepository;
        this.fileStorageService = fileStorageService;
        this.pdfTextExtractor = pdfTextExtractor;
        this.geminiClient = geminiClient;
    }

    @Override
    @Transactional
    public ResumeAnalysisResponse analyzeResume(String email, Long resumeId, ResumeAnalysisRequest request) {
        if (request == null || !Boolean.TRUE.equals(request.consent())) {
            throw new BadRequestException("You must consent to send your resume data for AI analysis");
        }

        User user = findUserByEmail(email);
        Resume resume = findOwnedResume(resumeId, user.getId());

        String customJobDescription = request.jobDescription() == null ? "" : request.jobDescription().trim();
        if (!customJobDescription.isEmpty()) {
            Resource pdfResource = fileStorageService.load(resume.getStoredFileName());
            String rawText = pdfTextExtractor.extractText(pdfResource);
            String sanitizedText = ResumeTextSanitizer.sanitize(rawText, user.getFullName(), user.getEmail());
            if (sanitizedText.isBlank()) {
                throw new BadRequestException(
                        "Resume PDF contains no extractable text. Scanned or image-only PDFs are not supported.");
            }
            GeminiAnalysisResult result = geminiClient.analyzeResume(sanitizedText, customJobDescription);
            return new ResumeAnalysisResponse(
                    null,
                    resume.getId(),
                    null,
                    result.score(),
                    result.strengths(),
                    result.missingSkills(),
                    result.suggestions(),
                    java.time.LocalDateTime.now()
            );
        }

        Job job = request.jobId() == null ? null : findJob(request.jobId());

        Optional<ResumeAnalysis> existingOpt =
                resumeAnalysisRepository.findLatestByResumeIdAndJobId(resume.getId(), request.jobId());
        if (existingOpt.isPresent() && isUpToDate(existingOpt.get(), job)) {
            return toResponse(existingOpt.get());
        }

        Resource pdfResource = fileStorageService.load(resume.getStoredFileName());
        String rawText = pdfTextExtractor.extractText(pdfResource);
        String sanitizedText = ResumeTextSanitizer.sanitize(rawText, user.getFullName(), user.getEmail());
        if (sanitizedText.isBlank()) {
            throw new BadRequestException(
                    "Resume PDF contains no extractable text. Scanned or image-only PDFs are not supported.");
        }

        String jobDescription = job == null ? null : formatJobDescription(job);
        GeminiAnalysisResult result = geminiClient.analyzeResume(sanitizedText, jobDescription);

        ResumeAnalysis analysis = new ResumeAnalysis();
        analysis.setResume(resume);
        analysis.setJob(job);
        analysis.setScore(result.score());
        analysis.setStrengths(result.strengths());
        analysis.setMissingSkills(result.missingSkills());
        analysis.setSuggestions(result.suggestions());

        ResumeAnalysis saved = resumeAnalysisRepository.save(analysis);
        return toResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public ResumeAnalysisResponse getLatestAnalysis(String email, Long resumeId, Long jobId) {
        User user = findUserByEmail(email);
        Resume resume = findOwnedResume(resumeId, user.getId());

        ResumeAnalysis analysis = resumeAnalysisRepository.findLatestByResumeIdAndJobId(resume.getId(), jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume analysis not found"));
        return toResponse(analysis);
    }

    private boolean isUpToDate(ResumeAnalysis existing, Job job) {
        if (job == null) {
            return true;
        }
        if (job.getUpdatedAt() == null || existing.getCreatedAt() == null) {
            return true;
        }
        return !job.getUpdatedAt().isAfter(existing.getCreatedAt());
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

    private Resume findOwnedResume(Long resumeId, Long candidateId) {
        return resumeRepository.findByIdAndCandidateIdAndDeletedFalse(resumeId, candidateId)
                .orElseThrow(() -> new ResourceNotFoundException("Resume not found"));
    }

    private Job findJob(Long jobId) {
        return jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
    }

    private ResumeAnalysisResponse toResponse(ResumeAnalysis analysis) {
        return new ResumeAnalysisResponse(
                analysis.getId(),
                analysis.getResume().getId(),
                analysis.getJob() == null ? null : analysis.getJob().getId(),
                analysis.getScore(),
                analysis.getStrengths(),
                analysis.getMissingSkills(),
                analysis.getSuggestions(),
                analysis.getCreatedAt()
        );
    }
}
