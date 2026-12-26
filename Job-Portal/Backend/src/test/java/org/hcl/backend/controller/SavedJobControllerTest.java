// MockMvc tests for SavedJobController including auth, role, and error responses.
package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.SavedJobResponse;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.SavedJobService;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(SavedJobController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class SavedJobControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SavedJobService savedJobService;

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

    private SavedJobResponse sampleSavedJob(Long jobId, JobStatus status) {
        JobResponse job = new JobResponse(
                jobId, "Backend Developer", "Desc", "Remote", JobType.FULL_TIME,
                BigDecimal.TEN, BigDecimal.valueOf(100), 2, "Java",
                LocalDate.now().plusDays(10), status, "Acme Corp", 1L, null, LocalDateTime.now());
        return new SavedJobResponse(job, LocalDateTime.now());
    }

    @Test
    void saveJob_whenCandidate_returns201() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        when(savedJobService.saveJob("candidate@example.com", 10L))
                .thenReturn(sampleSavedJob(10L, JobStatus.OPEN));

        mockMvc.perform(post("/api/v1/saved-jobs/10")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.job.id").value(10))
                .andExpect(jsonPath("$.job.companyName").value("Acme Corp"))
                .andExpect(jsonPath("$.savedAt").exists());
    }

    @Test
    void saveJob_whenNotFoundOrClosedOrDuplicate_returnsExpectedStatuses() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        when(savedJobService.saveJob("candidate@example.com", 99L))
                .thenThrow(new ResourceNotFoundException("Job not found"));
        when(savedJobService.saveJob("candidate@example.com", 88L))
                .thenThrow(new BadRequestException("Job is not open"));
        when(savedJobService.saveJob("candidate@example.com", 77L))
                .thenThrow(new ConflictException("Job is already saved"));

        mockMvc.perform(post("/api/v1/saved-jobs/99")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isNotFound());
        mockMvc.perform(post("/api/v1/saved-jobs/88")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isBadRequest());
        mockMvc.perform(post("/api/v1/saved-jobs/77")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isConflict());
    }

    @Test
    void unsaveJob_whenSaved_returns200_andWhenMissing_returns404() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        when(savedJobService.unsaveJob("candidate@example.com", 10L))
                .thenReturn(new MessageResponse("Job removed from saved jobs."));
        when(savedJobService.unsaveJob("candidate@example.com", 99L))
                .thenThrow(new ResourceNotFoundException("Saved job not found"));

        mockMvc.perform(delete("/api/v1/saved-jobs/10")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.message").value("Job removed from saved jobs."));
        mockMvc.perform(delete("/api/v1/saved-jobs/99")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isNotFound());
    }

    @Test
    void getMySavedJobs_whenCandidate_usesDefaultPaginationNewestFirst() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        PageResponse<SavedJobResponse> page = new PageResponse<>(
                List.of(sampleSavedJob(10L, JobStatus.CLOSED)), 0, 10, 1, 1, true);
        when(savedJobService.getMySavedJobs(eq("candidate@example.com"), any(Pageable.class)))
                .thenReturn(page);

        mockMvc.perform(get("/api/v1/saved-jobs")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].job.id").value(10))
                .andExpect(jsonPath("$.content[0].job.status").value("CLOSED"));

        ArgumentCaptor<Pageable> captor = ArgumentCaptor.forClass(Pageable.class);
        verify(savedJobService).getMySavedJobs(eq("candidate@example.com"), captor.capture());
        Pageable captured = captor.getValue();
        assertThat(captured.getPageSize()).isEqualTo(10);
        assertThat(captured.getSort().getOrderFor("createdAt")).isNotNull();
        assertThat(captured.getSort().getOrderFor("createdAt").getDirection()).isEqualTo(Sort.Direction.DESC);
    }

    @Test
    void getSavedJobIds_whenCandidate_returnsIds() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        when(savedJobService.getSavedJobIds("candidate@example.com")).thenReturn(List.of(1L, 5L, 9L));

        mockMvc.perform(get("/api/v1/saved-jobs/ids")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0]").value(1))
                .andExpect(jsonPath("$[1]").value(5))
                .andExpect(jsonPath("$[2]").value(9));
    }

    @Test
    void savedJobEndpoints_whenUnauthenticated_return401() throws Exception {
        mockMvc.perform(post("/api/v1/saved-jobs/10")).andExpect(status().isUnauthorized());
        mockMvc.perform(delete("/api/v1/saved-jobs/10")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/saved-jobs")).andExpect(status().isUnauthorized());
        mockMvc.perform(get("/api/v1/saved-jobs/ids")).andExpect(status().isUnauthorized());
    }

    @Test
    void savedJobEndpoints_whenRecruiterOrAdmin_return403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        mockUser("admin-token", "admin@example.com", "ADMIN");

        mockMvc.perform(post("/api/v1/saved-jobs/10").header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(delete("/api/v1/saved-jobs/10").header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/saved-jobs").header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/v1/saved-jobs/ids").header("Authorization", "Bearer admin-token"))
                .andExpect(status().isForbidden());
    }
}
