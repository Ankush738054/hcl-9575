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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.core.io.Resource;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.ArgumentMatchers.isNull;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ResumeAnalysisServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private ResumeRepository resumeRepository;

    @Mock
    private JobRepository jobRepository;

    @Mock
    private ResumeAnalysisRepository resumeAnalysisRepository;

    @Mock
    private FileStorageService fileStorageService;

    @Mock
    private PdfTextExtractor pdfTextExtractor;

    @Mock
    private GeminiClient geminiClient;

    @InjectMocks
    private ResumeAnalysisServiceImpl service;

    private User buildUser(Long id, String name, String email) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setFullName(name);
        user.setEmail(email);
        return user;
    }

    private Resume buildResume(Long id, User owner, String storedFileName) {
        Resume resume = new Resume();
        ReflectionTestUtils.setField(resume, "id", id);
        resume.setCandidate(owner);
        resume.setStoredFileName(storedFileName);
        resume.setDeleted(false);
        return resume;
    }

    private Job buildJob(Long id, LocalDateTime updatedAt) {
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", id);
        ReflectionTestUtils.setField(job, "updatedAt", updatedAt);
        job.setTitle("Backend Engineer");
        job.setSkillsRequired("Java, Spring Boot");
        job.setDescription("Build scalable REST APIs.");
        return job;
    }

    private ResumeAnalysis buildAnalysis(Long id, Resume resume, Job job, int score, LocalDateTime createdAt) {
        ResumeAnalysis analysis = new ResumeAnalysis();
        ReflectionTestUtils.setField(analysis, "id", id);
        ReflectionTestUtils.setField(analysis, "createdAt", createdAt);
        analysis.setResume(resume);
        analysis.setJob(job);
        analysis.setScore(score);
        analysis.setStrengths("Strong Java skills.");
        analysis.setMissingSkills("Kubernetes");
        analysis.setSuggestions("Add cloud projects.");
        return analysis;
    }

    @Test
    void analyzeResume_whenConsentFalse_throwsBadRequest() {
        ResumeAnalysisRequest request = new ResumeAnalysisRequest(false, null);

        assertThatThrownBy(() -> service.analyzeResume("alice@example.com", 1L, request))
                .isInstanceOf(BadRequestException.class);
        verify(geminiClient, never()).analyzeResume(any(), any());
    }

    @Test
    void analyzeResume_whenNoExistingAnalysis_sanitizesTextCallsGeminiAndSaves() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        Resume resume = buildResume(1L, user, "stored.pdf");
        Resource pdf = new ByteArrayResource(new byte[]{1, 2, 3});
        String rawText = "Alice Johnson alice@example.com +1 (555) 123-4567 https://alice.dev Java Spring Boot";

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(1L, null)).thenReturn(Optional.empty());
        when(fileStorageService.load("stored.pdf")).thenReturn(pdf);
        when(pdfTextExtractor.extractText(pdf)).thenReturn(rawText);
        when(geminiClient.analyzeResume(any(), isNull()))
                .thenReturn(new GeminiAnalysisResult(85, "Strong Java", "Docker", "Add metrics"));
        when(resumeAnalysisRepository.save(any(ResumeAnalysis.class))).thenAnswer(inv -> {
            ResumeAnalysis saved = inv.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 50L);
            ReflectionTestUtils.setField(saved, "createdAt", LocalDateTime.now());
            return saved;
        });

        ResumeAnalysisResponse response = service.analyzeResume(
                "alice@example.com", 1L, new ResumeAnalysisRequest(true, null));

        assertThat(response.id()).isEqualTo(50L);
        assertThat(response.resumeId()).isEqualTo(1L);
        assertThat(response.jobId()).isNull();
        assertThat(response.score()).isEqualTo(85);

        ArgumentCaptor<String> textCaptor = ArgumentCaptor.forClass(String.class);
        verify(geminiClient).analyzeResume(textCaptor.capture(), isNull());
        assertThat(textCaptor.getValue())
                .doesNotContain("Alice Johnson")
                .doesNotContain("alice@example.com")
                .doesNotContain("(555) 123-4567")
                .doesNotContain("https://alice.dev")
                .contains("[NAME]")
                .contains("[EMAIL]")
                .contains("[PHONE]")
                .contains("[URL]");
    }

    @Test
    void analyzeResume_whenSavedAnalysisExistsAndJobNotUpdated_reusesSavedWithoutCallingGemini() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        Resume resume = buildResume(1L, user, "stored.pdf");
        LocalDateTime t1 = LocalDateTime.of(2026, 1, 1, 10, 0);
        LocalDateTime t2 = LocalDateTime.of(2026, 1, 1, 12, 0);
        Job job = buildJob(20L, t1);
        ResumeAnalysis existing = buildAnalysis(77L, resume, job, 88, t2);

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(jobRepository.findById(20L)).thenReturn(Optional.of(job));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(1L, 20L)).thenReturn(Optional.of(existing));

        ResumeAnalysisResponse response = service.analyzeResume(
                "alice@example.com", 1L, new ResumeAnalysisRequest(true, 20L));

        assertThat(response.id()).isEqualTo(77L);
        assertThat(response.score()).isEqualTo(88);
        verify(geminiClient, never()).analyzeResume(any(), any());
        verify(resumeAnalysisRepository, never()).save(any());
    }

    @Test
    void analyzeResume_whenJobUpdatedAfterSavedAnalysis_callsGeminiAgain() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        Resume resume = buildResume(1L, user, "stored.pdf");
        LocalDateTime analysisTime = LocalDateTime.of(2026, 1, 1, 10, 0);
        LocalDateTime jobUpdatedTime = LocalDateTime.of(2026, 1, 1, 12, 0);
        Job job = buildJob(20L, jobUpdatedTime);
        ResumeAnalysis existing = buildAnalysis(77L, resume, job, 70, analysisTime);
        Resource pdf = new ByteArrayResource(new byte[]{1, 2, 3});

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(jobRepository.findById(20L)).thenReturn(Optional.of(job));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(1L, 20L)).thenReturn(Optional.of(existing));
        when(fileStorageService.load("stored.pdf")).thenReturn(pdf);
        when(pdfTextExtractor.extractText(pdf)).thenReturn("Java Spring Boot developer");
        when(geminiClient.analyzeResume(any(), any()))
                .thenReturn(new GeminiAnalysisResult(91, "Great fit", "None", "Ready to apply"));
        when(resumeAnalysisRepository.save(any(ResumeAnalysis.class))).thenAnswer(inv -> {
            ResumeAnalysis saved = inv.getArgument(0);
            ReflectionTestUtils.setField(saved, "id", 78L);
            ReflectionTestUtils.setField(saved, "createdAt", LocalDateTime.of(2026, 1, 1, 12, 5));
            return saved;
        });

        ResumeAnalysisResponse response = service.analyzeResume(
                "alice@example.com", 1L, new ResumeAnalysisRequest(true, 20L));

        assertThat(response.id()).isEqualTo(78L);
        assertThat(response.score()).isEqualTo(91);
        verify(geminiClient).analyzeResume(any(), any());
    }

    @Test
    void analyzeResume_whenResumeNotOwnedOrDeleted_throwsNotFound() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(99L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.analyzeResume(
                "alice@example.com", 99L, new ResumeAnalysisRequest(true, null)))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(geminiClient, never()).analyzeResume(any(), any());
    }

    @Test
    void getLatestAnalysis_whenFound_returnsResponse() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        Resume resume = buildResume(1L, user, "stored.pdf");
        ResumeAnalysis analysis = buildAnalysis(55L, resume, null, 80, LocalDateTime.now());

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(eq(1L), isNull()))
                .thenReturn(Optional.of(analysis));

        ResumeAnalysisResponse response = service.getLatestAnalysis("alice@example.com", 1L, null);

        assertThat(response.id()).isEqualTo(55L);
        assertThat(response.score()).isEqualTo(80);
    }

    @Test
    void getLatestAnalysis_whenMissing_throwsNotFound() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        Resume resume = buildResume(1L, user, "stored.pdf");

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(resumeAnalysisRepository.findLatestByResumeIdAndJobId(1L, 20L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> service.getLatestAnalysis("alice@example.com", 1L, 20L))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void analyzeResume_withPastedJobDescription_callsGeminiWithoutSavingOrLookingUpJob() {
        User user = buildUser(10L, "Alice Johnson", "alice@example.com");
        Resume resume = buildResume(1L, user, "stored.pdf");
        Resource pdf = new ByteArrayResource(new byte[]{1, 2, 3});
        String jd = "Need Spring Boot and PostgreSQL experience";

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(resumeRepository.findByIdAndCandidateIdAndDeletedFalse(1L, 10L)).thenReturn(Optional.of(resume));
        when(fileStorageService.load("stored.pdf")).thenReturn(pdf);
        when(pdfTextExtractor.extractText(pdf)).thenReturn("Java Spring Boot developer");
        when(geminiClient.analyzeResume(any(), eq(jd)))
                .thenReturn(new GeminiAnalysisResult(79, "Spring Boot match", "PostgreSQL", "Add DB projects"));

        ResumeAnalysisResponse response = service.analyzeResume(
                "alice@example.com", 1L, new ResumeAnalysisRequest(true, null, jd));

        assertThat(response.id()).isNull();
        assertThat(response.jobId()).isNull();
        assertThat(response.score()).isEqualTo(79);
        assertThat(response.missingSkills()).isEqualTo("PostgreSQL");
        verify(jobRepository, never()).findById(any());
        verify(resumeAnalysisRepository, never()).save(any());
    }
}
