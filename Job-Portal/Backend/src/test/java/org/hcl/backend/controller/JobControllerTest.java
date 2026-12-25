package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.JobService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.domain.Pageable;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(JobController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class JobControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private JobService jobService;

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

    private JobRequest createJobRequest(String title, BigDecimal salaryMin, BigDecimal salaryMax) {
        return new JobRequest(
                title,
                "Build Spring Boot services",
                "Bangalore",
                JobType.FULL_TIME,
                salaryMin,
                salaryMax,
                2,
                "Java, Spring Boot",
                LocalDate.now().plusDays(15)
        );
    }

    @Test
    void searchJobs_withoutToken_returns200() throws Exception {
        JobResponse job = new JobResponse(
                10L, "Java Engineer", "Build Spring Boot services", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                2, "Java, Spring Boot", LocalDate.now().plusDays(15), JobStatus.OPEN,
                "Acme Corp", 5L, null, LocalDateTime.now());
        PageResponse<JobResponse> page = new PageResponse<>(List.of(job), 0, 10, 1, 1, true);
        when(jobService.searchJobs(eq("java"), eq("bangalore"), any(), any(Pageable.class))).thenReturn(page);

        mockMvc.perform(get("/api/v1/jobs")
                        .param("keyword", "java")
                        .param("location", "bangalore"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].title").value("Java Engineer"))
                .andExpect(jsonPath("$.totalElements").value(1));
    }

    @Test
    void getJob_withoutToken_returns200() throws Exception {
        JobResponse job = new JobResponse(
                10L, "Java Engineer", "Build Spring Boot services", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                2, "Java, Spring Boot", LocalDate.now().plusDays(15), JobStatus.OPEN,
                "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobService.getJobById(10L)).thenReturn(job);

        mockMvc.perform(get("/api/v1/jobs/10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.title").value("Java Engineer"));
    }

    @Test
    void createJob_withoutToken_returns401() throws Exception {
        JobRequest request = createJobRequest("Java Engineer", new BigDecimal("50000"), new BigDecimal("90000"));

        mockMvc.perform(post("/api/v1/jobs")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void createJob_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        JobRequest request = createJobRequest("Java Engineer", new BigDecimal("50000"), new BigDecimal("90000"));

        mockMvc.perform(post("/api/v1/jobs")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void createJob_whenBlankTitle_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRequest request = createJobRequest("", new BigDecimal("50000"), new BigDecimal("90000"));

        mockMvc.perform(post("/api/v1/jobs")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void createJob_whenSalaryMinGreaterThanMax_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRequest request = createJobRequest("Java Engineer", new BigDecimal("120000"), new BigDecimal("80000"));
        when(jobService.createJob(eq("recruiter@example.com"), any(JobRequest.class)))
                .thenThrow(new BadRequestException("Salary minimum cannot be greater than salary maximum"));

        mockMvc.perform(post("/api/v1/jobs")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void createJob_whenValidRecruiterRequest_returns201() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRequest request = createJobRequest("Java Engineer", new BigDecimal("50000"), new BigDecimal("90000"));
        JobResponse response = new JobResponse(
                10L, "Java Engineer", "Build Spring Boot services", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                2, "Java, Spring Boot", request.deadline(), JobStatus.OPEN,
                "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobService.createJob(eq("recruiter@example.com"), any(JobRequest.class))).thenReturn(response);

        mockMvc.perform(post("/api/v1/jobs")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(10))
                .andExpect(jsonPath("$.status").value("OPEN"));
    }

    @Test
    void closeJob_whenAdminRole_returns200() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");
        JobResponse response = new JobResponse(
                10L, "Java Engineer", "Build Spring Boot services", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                2, "Java, Spring Boot", LocalDate.now().plusDays(15), JobStatus.CLOSED,
                "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobService.closeJob(10L, "admin@example.com", Role.ADMIN)).thenReturn(response);

        mockMvc.perform(patch("/api/v1/jobs/10/close")
                        .header("Authorization", "Bearer admin-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("CLOSED"));
    }

    @Test
    void updateJob_whenValidRecruiterRequest_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRequest request = createJobRequest("Senior Java Engineer", new BigDecimal("70000"), new BigDecimal("110000"));
        JobResponse response = new JobResponse(
                10L, "Senior Java Engineer", "Build Spring Boot services", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("70000"), new BigDecimal("110000"),
                2, "Java, Spring Boot", request.deadline(), JobStatus.OPEN,
                "Acme Corp", 5L, null, LocalDateTime.now());
        when(jobService.updateJob(eq(10L), eq("recruiter@example.com"), any(JobRequest.class))).thenReturn(response);

        mockMvc.perform(put("/api/v1/jobs/10")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.title").value("Senior Java Engineer"));
    }

    @Test
    void updateJob_whenBlankTitle_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRequest request = createJobRequest("", new BigDecimal("50000"), new BigDecimal("90000"));

        mockMvc.perform(put("/api/v1/jobs/10")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void updateJob_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        JobRequest request = createJobRequest("Java Engineer", new BigDecimal("50000"), new BigDecimal("90000"));

        mockMvc.perform(put("/api/v1/jobs/10")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void updateJob_whenJobClosed_returns409() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobRequest request = createJobRequest("Java Engineer", new BigDecimal("50000"), new BigDecimal("90000"));
        when(jobService.updateJob(eq(10L), eq("recruiter@example.com"), any(JobRequest.class)))
                .thenThrow(new ConflictException("Closed job cannot be edited"));

        mockMvc.perform(put("/api/v1/jobs/10")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409));
    }
}
