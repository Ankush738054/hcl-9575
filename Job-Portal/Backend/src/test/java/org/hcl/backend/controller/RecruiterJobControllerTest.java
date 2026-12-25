package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterJobResponse;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;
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
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RecruiterJobController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class RecruiterJobControllerTest {

    @Autowired
    private MockMvc mockMvc;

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

    @Test
    void getMyJobs_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/recruiter/jobs"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getMyJobs_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/recruiter/jobs")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getMyJobs_whenRecruiterRole_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        JobResponse job = new JobResponse(
                10L, "Java Engineer", "Spring Boot role", "Bangalore",
                JobType.FULL_TIME, new BigDecimal("50000"), new BigDecimal("90000"),
                2, "Java", LocalDate.now().plusDays(10), JobStatus.OPEN,
                "Acme Corp", 5L, null, LocalDateTime.now());
        PageResponse<RecruiterJobResponse> page = new PageResponse<>(
                List.of(new RecruiterJobResponse(job, 3L)), 0, 10, 1, 1, true);
        when(jobService.getRecruiterJobs(eq("recruiter@example.com"), any(Pageable.class))).thenReturn(page);

        mockMvc.perform(get("/api/v1/recruiter/jobs")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].applicationCount").value(3));
    }
}
