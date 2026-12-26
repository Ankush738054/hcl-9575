package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.ResumeAnalysisRequest;
import org.hcl.backend.dto.ResumeAnalysisResponse;
import org.hcl.backend.dto.ResumeDownload;
import org.hcl.backend.dto.ResumeResponse;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.ResumeAnalysisService;
import org.hcl.backend.service.ResumeService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ResumeController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class ResumeControllerTest {

    private static final byte[] VALID_PDF_BYTES = "%PDF-1.4 content".getBytes(StandardCharsets.UTF_8);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ResumeService resumeService;

    @MockitoBean
    private ResumeAnalysisService resumeAnalysisService;

    @MockitoBean
    private JwtUtil jwtUtil;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    private void mockUser(String token, String email, String role) {
        UserDetails details = User.withUsername(email)
                .password("hashed")
                .authorities("ROLE_" + role)
                .build();
        when(jwtUtil.isTokenValid(token)).thenReturn(true);
        when(jwtUtil.extractEmail(token)).thenReturn(email);
        when(customUserDetailsService.loadUserByUsername(email)).thenReturn(details);
    }

    @Test
    void uploadResume_whenCandidateRole_returns201() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", VALID_PDF_BYTES);
        ResumeResponse response = new ResumeResponse(1L, "cv.pdf", (long) VALID_PDF_BYTES.length, LocalDateTime.now());
        when(resumeService.uploadResume(eq("candidate@example.com"), any())).thenReturn(response);

        mockMvc.perform(multipart("/api/v1/candidates/me/resumes")
                        .file(file)
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.originalFileName").value("cv.pdf"))
                .andExpect(jsonPath("$.storedFileName").doesNotExist());
    }

    @Test
    void uploadResume_whenLimitExceeded_returns409() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", VALID_PDF_BYTES);
        when(resumeService.uploadResume(eq("candidate@example.com"), any()))
                .thenThrow(new ConflictException("You can upload a maximum of 2 resumes"));

        mockMvc.perform(multipart("/api/v1/candidates/me/resumes")
                        .file(file)
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void uploadResume_whenInvalidPdf_returns400() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        MockMultipartFile file = new MockMultipartFile("file", "cv.txt", "text/plain", "nope".getBytes(StandardCharsets.UTF_8));
        when(resumeService.uploadResume(eq("candidate@example.com"), any()))
                .thenThrow(new BadRequestException("Only PDF files are allowed"));

        mockMvc.perform(multipart("/api/v1/candidates/me/resumes")
                        .file(file)
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void getMyResumes_whenCandidateRole_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ResumeResponse response = new ResumeResponse(1L, "cv.pdf", 123L, LocalDateTime.now());
        when(resumeService.getMyResumes("candidate@example.com")).thenReturn(List.of(response));

        mockMvc.perform(get("/api/v1/candidates/me/resumes")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].originalFileName").value("cv.pdf"))
                .andExpect(jsonPath("$[0].storedFileName").doesNotExist());
    }

    @Test
    void downloadResume_whenExists_returnsPdfAttachment() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ResumeDownload download = new ResumeDownload(
                new ByteArrayResource(VALID_PDF_BYTES), "my resume.pdf", "application/pdf");
        when(resumeService.downloadResume("candidate@example.com", 1L)).thenReturn(download);

        mockMvc.perform(get("/api/v1/candidates/me/resumes/1/download")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("attachment")))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("my resume.pdf")))
                .andExpect(content().bytes(VALID_PDF_BYTES));
    }

    @Test
    void downloadResume_whenNotFound_returns404() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        when(resumeService.downloadResume("candidate@example.com", 99L))
                .thenThrow(new ResourceNotFoundException("Resume not found"));

        mockMvc.perform(get("/api/v1/candidates/me/resumes/99/download")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void deleteResume_whenExists_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        when(resumeService.deleteResume("candidate@example.com", 1L))
                .thenReturn(new MessageResponse("Resume deleted successfully."));

        mockMvc.perform(delete("/api/v1/candidates/me/resumes/1")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Resume deleted successfully."));
    }

    @Test
    void resumeEndpoints_whenRecruiterRole_return403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        MockMultipartFile file = new MockMultipartFile("file", "cv.pdf", "application/pdf", VALID_PDF_BYTES);

        mockMvc.perform(multipart("/api/v1/candidates/me/resumes")
                        .file(file)
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/candidates/me/resumes")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/candidates/me/resumes/1/download")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/candidates/me/resumes/1")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/v1/candidates/me/resumes/1/analysis")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"consent\":true}"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/candidates/me/resumes/1/analysis")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
    }

    @Test
    void analyzeResume_whenCandidateAndConsentTrue_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ResumeAnalysisResponse response = new ResumeAnalysisResponse(
                10L, 1L, 5L, 84, "Strong Java", "Kubernetes", "Add K8s projects", LocalDateTime.now());
        when(resumeAnalysisService.analyzeResume(
                eq("candidate@example.com"), eq(1L), any(ResumeAnalysisRequest.class)))
                .thenReturn(response);

        mockMvc.perform(post("/api/v1/candidates/me/resumes/1/analysis")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"consent\":true,\"jobId\":5}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.resumeId").value(1))
                .andExpect(jsonPath("$.jobId").value(5))
                .andExpect(jsonPath("$.score").value(84));
    }

    @Test
    void analyzeResume_whenConsentFalse_returns400() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(post("/api/v1/candidates/me/resumes/1/analysis")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"consent\":false}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void getLatestAnalysis_whenExists_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ResumeAnalysisResponse response = new ResumeAnalysisResponse(
                10L, 1L, null, 76, "Good structure", "None", "Add metrics", LocalDateTime.now());
        when(resumeAnalysisService.getLatestAnalysis("candidate@example.com", 1L, null))
                .thenReturn(response);

        mockMvc.perform(get("/api/v1/candidates/me/resumes/1/analysis")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.score").value(76));
    }

    @Test
    void uploadResume_whenFilePartMissing_returns400() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(multipart("/api/v1/candidates/me/resumes")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.message").value("Required file part 'file' is missing"));
    }

    @Test
    void uploadResume_whenNotMultipart_returns415() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(post("/api/v1/candidates/me/resumes")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnsupportedMediaType())
                .andExpect(jsonPath("$.status").value(415))
                .andExpect(jsonPath("$.message").value("Content type is not supported"));
    }
}
