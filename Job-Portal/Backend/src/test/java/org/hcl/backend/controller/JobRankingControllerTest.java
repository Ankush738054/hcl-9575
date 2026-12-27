package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.JobRankingResponse;
import org.hcl.backend.dto.RankedApplicantItem;
import org.hcl.backend.dto.RankingConfirmRequest;
import org.hcl.backend.dto.RankingConfirmResponse;
import org.hcl.backend.dto.UnrankedApplicantItem;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.RankingState;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.JobRankingService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(JobRankingController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class JobRankingControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JobRankingService jobRankingService;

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
    void startRanking_whenRecruiterOwner_returns202() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRankingResponse response = new JobRankingResponse(
                10L, RankingState.RUNNING, 3, 0, 0, LocalDateTime.now(), null, List.of(), List.of());
        when(jobRankingService.startRanking("recruiter@example.com", 10L)).thenReturn(response);

        mockMvc.perform(post("/api/v1/jobs/10/ranking")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isAccepted())
                .andExpect(jsonPath("$.jobId").value(10))
                .andExpect(jsonPath("$.state").value("RUNNING"))
                .andExpect(jsonPath("$.total").value(3));
    }

    @Test
    void startRanking_whenAlreadyRunning_returns409() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        when(jobRankingService.startRanking("recruiter@example.com", 10L))
                .thenThrow(new ConflictException("Ranking is already running for this job"));

        mockMvc.perform(post("/api/v1/jobs/10/ranking")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }

    @Test
    void getRanking_whenRecruiterOwner_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        RankedApplicantItem ranked = new RankedApplicantItem(
                1L, 101L, "Alice", "alice@example.com", ApplicationStatus.APPLIED,
                90, "Strong Java", "None", "Ready", LocalDateTime.now());
        UnrankedApplicantItem unranked = new UnrankedApplicantItem(
                2L, "Bob", "bob@example.com", ApplicationStatus.APPLIED, "Candidate did not grant AI consent");
        JobRankingResponse response = new JobRankingResponse(
                10L, RankingState.COMPLETED, 1, 1, 0, LocalDateTime.now(), LocalDateTime.now(),
                List.of(ranked), List.of(unranked));
        when(jobRankingService.getRanking("recruiter@example.com", 10L)).thenReturn(response);

        mockMvc.perform(get("/api/v1/jobs/10/ranking")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.state").value("COMPLETED"))
                .andExpect(jsonPath("$.ranked[0].score").value(90))
                .andExpect(jsonPath("$.notRanked[0].reason").value("Candidate did not grant AI consent"));
    }

    @Test
    void rankingEndpoints_whenCandidateRole_return403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(post("/api/v1/jobs/10/ranking")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/jobs/10/ranking")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden());
    }

    @Test
    void rankingEndpoints_withoutToken_return401() throws Exception {
        mockMvc.perform(post("/api/v1/jobs/10/ranking"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/jobs/10/ranking"))
                .andExpect(status().isUnauthorized());
        mockMvc.perform(post("/api/v1/jobs/10/ranking/confirm")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topN\":1,\"rankingStartedAt\":\"2026-01-01T10:00:00\",\"dryRun\":true}"))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void confirmRanking_whenRecruiterOwner_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        LocalDateTime startedAt = LocalDateTime.of(2026, 1, 1, 10, 0);
        RankingConfirmResponse response = new RankingConfirmResponse(
                10L, 2, startedAt, true, List.of(), List.of(), List.of());
        when(jobRankingService.confirmRanking(eq("recruiter@example.com"), eq(10L), any(RankingConfirmRequest.class)))
                .thenReturn(response);

        mockMvc.perform(post("/api/v1/jobs/10/ranking/confirm")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topN\":2,\"rankingStartedAt\":\"2026-01-01T10:00:00\",\"dryRun\":true}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.jobId").value(10))
                .andExpect(jsonPath("$.topN").value(2))
                .andExpect(jsonPath("$.dryRun").value(true));
    }

    @Test
    void confirmRanking_whenTopNInvalid_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");

        mockMvc.perform(post("/api/v1/jobs/10/ranking/confirm")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topN\":0,\"rankingStartedAt\":\"2026-01-01T10:00:00\",\"dryRun\":false}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void confirmRanking_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(post("/api/v1/jobs/10/ranking/confirm")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"topN\":1,\"rankingStartedAt\":\"2026-01-01T10:00:00\",\"dryRun\":true}"))
                .andExpect(status().isForbidden());
    }
}
