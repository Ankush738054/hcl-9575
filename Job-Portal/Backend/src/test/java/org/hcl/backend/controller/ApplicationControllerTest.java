package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.ApplicationResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterApplicantResponse;
import org.hcl.backend.dto.ResumeDownload;
import org.hcl.backend.dto.StatusUpdateRequest;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.ApplicationService;
import org.hcl.backend.service.ImageService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.data.domain.Pageable;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.nio.charset.StandardCharsets;
import java.time.LocalDateTime;
import java.util.List;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(ApplicationController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class ApplicationControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private ApplicationService applicationService;

    @MockitoBean
    private ImageService imageService;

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
    void applyToJob_withoutToken_returns401() throws Exception {
        ApplicationRequest request = new ApplicationRequest("Cover note", 10L);

        mockMvc.perform(post("/api/v1/jobs/1/applications")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void applyToJob_whenRecruiterRole_returns403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        ApplicationRequest request = new ApplicationRequest("Cover note", 10L);

        mockMvc.perform(post("/api/v1/jobs/1/applications")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void applyToJob_whenCandidateValid_returns201() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ApplicationRequest request = new ApplicationRequest("Cover note", 10L);
        ApplicationResponse response = new ApplicationResponse(
                100L, 1L, "Java Engineer", "Acme Corp", ApplicationStatus.APPLIED, "Cover note", LocalDateTime.now(), 10L, "cv.pdf");
        when(applicationService.apply(eq(1L), eq("candidate@example.com"), any(ApplicationRequest.class)))
                .thenReturn(response);

        mockMvc.perform(post("/api/v1/jobs/1/applications")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(100))
                .andExpect(jsonPath("$.status").value("APPLIED"))
                .andExpect(jsonPath("$.resumeId").value(10))
                .andExpect(jsonPath("$.resumeFileName").value("cv.pdf"));
    }

    @Test
    void applyToJob_whenResumeIdMissing_returns400() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ApplicationRequest request = new ApplicationRequest("Cover note", null);

        mockMvc.perform(post("/api/v1/jobs/1/applications")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("resumeId"));
    }

    @Test
    void applyToJob_whenConflict_returns409() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ApplicationRequest request = new ApplicationRequest("Cover note", 10L);
        when(applicationService.apply(eq(1L), eq("candidate@example.com"), any(ApplicationRequest.class)))
                .thenThrow(new ConflictException("You have already applied to this job"));

        mockMvc.perform(post("/api/v1/jobs/1/applications")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void getMyApplications_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/applications/me"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getApplicants_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/jobs/1/applications")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getApplicants_whenRecruiterRole_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        RecruiterApplicantResponse applicant = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.APPLIED, "Cover note", null, LocalDateTime.now(), 10L, "cv.pdf", false, true);
        PageResponse<RecruiterApplicantResponse> page = new PageResponse<>(List.of(applicant), 0, 10, 1, 1, true);
        when(applicationService.getApplicantForJob(eq(1L), eq("recruiter@example.com"), any(Pageable.class)))
                .thenReturn(page);

        mockMvc.perform(get("/api/v1/jobs/1/applications")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].candidateEmail").value("alice@example.com"))
                .andExpect(jsonPath("$.content[0].resumeId").value(10))
                .andExpect(jsonPath("$.content[0].resumeFileName").value("cv.pdf"))
                .andExpect(jsonPath("$.content[0].aiConsent").value(true));
    }

    @Test
    void updateStatus_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Note");

        mockMvc.perform(patch("/api/v1/applications/100/status")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void updateStatus_whenStatusNull_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        StatusUpdateRequest request = new StatusUpdateRequest(null, "Note");

        mockMvc.perform(patch("/api/v1/applications/100/status")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("status"));
    }

    @Test
    void updateStatus_whenNotJobOwner_returns403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Note");
        when(applicationService.updateStatus(eq(100L), eq("recruiter@example.com"), any(StatusUpdateRequest.class)))
                .thenThrow(new ForbiddenException("You are not the owner of this application"));

        mockMvc.perform(patch("/api/v1/applications/100/status")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void updateStatus_whenInvalidTransition_returns409() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.HIRED, "Note");
        when(applicationService.updateStatus(eq(100L), eq("recruiter@example.com"), any(StatusUpdateRequest.class)))
                .thenThrow(new ConflictException("Cannot change status from APPLIED to HIRED"));

        mockMvc.perform(patch("/api/v1/applications/100/status")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void updateStatus_whenValidRecruiter_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        StatusUpdateRequest request = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Strong profile");
        RecruiterApplicantResponse response = new RecruiterApplicantResponse(
                100L, "Alice", "alice@example.com", ApplicationStatus.UNDER_REVIEW, "Cover note", "Strong profile", LocalDateTime.now(), null, null, false, false);
        when(applicationService.updateStatus(eq(100L), eq("recruiter@example.com"), any(StatusUpdateRequest.class)))
                .thenReturn(response);

        mockMvc.perform(patch("/api/v1/applications/100/status")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNDER_REVIEW"));
    }

    @Test
    void withdraw_whenCandidateValid_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        ApplicationResponse response = new ApplicationResponse(
                100L, 1L, "Java Engineer", "Acme Corp", ApplicationStatus.WITHDRAWN, "Cover note", LocalDateTime.now(), null, null);
        lenient().when(applicationService.withdraw(100L, "candidate@example.com")).thenReturn(response);

        mockMvc.perform(patch("/api/v1/applications/100/withdraw")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("WITHDRAWN"));
    }

    @Test
    void withdraw_whenRecruiterRole_returns403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");

        mockMvc.perform(patch("/api/v1/applications/100/withdraw")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void withdraw_whenAlreadyWithdrawn_returns409() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        lenient().when(applicationService.withdraw(100L, "candidate@example.com"))
                .thenThrow(new ConflictException("Application already withdrawn"));

        mockMvc.perform(patch("/api/v1/applications/100/withdraw")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void withdraw_withoutToken_returns401() throws Exception {
        mockMvc.perform(patch("/api/v1/applications/100/withdraw"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void downloadApplicantResume_whenRecruiterOwner_returnsPdfAttachment() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        byte[] pdfBytes = "%PDF-1.4 content".getBytes(StandardCharsets.UTF_8);
        ResumeDownload download = new ResumeDownload(
                new ByteArrayResource(pdfBytes), "alice cv.pdf", "application/pdf");
        when(applicationService.downloadApplicantResume(100L, "recruiter@example.com")).thenReturn(download);

        mockMvc.perform(get("/api/v1/applications/100/resume")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.APPLICATION_PDF))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("attachment")))
                .andExpect(header().string(HttpHeaders.CONTENT_DISPOSITION, containsString("alice cv.pdf")))
                .andExpect(content().bytes(pdfBytes));
    }

    @Test
    void downloadApplicantResume_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/applications/100/resume")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden());
    }

    @Test
    void downloadApplicantResume_whenNoResume_returns404() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        when(applicationService.downloadApplicantResume(100L, "recruiter@example.com"))
                .thenThrow(new ResourceNotFoundException("Resume not found for this application"));

        mockMvc.perform(get("/api/v1/applications/100/resume")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void applicantImageEndpoints_whenCandidateRole_return403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/applications/100/candidate-photo")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/applications/100/candidate-cover")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden());
    }
}
