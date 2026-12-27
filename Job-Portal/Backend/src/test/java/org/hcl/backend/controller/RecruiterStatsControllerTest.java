package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.ApplicationStatusCount;
import org.hcl.backend.dto.DailyApplicationCount;
import org.hcl.backend.dto.JobApplicationStat;
import org.hcl.backend.dto.RecruiterStatsResponse;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.RecruiterStatsService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.autoconfigure.ImportAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.SecurityFilterAutoConfiguration;
import org.springframework.boot.security.autoconfigure.web.servlet.ServletWebSecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDate;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(RecruiterStatsController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class RecruiterStatsControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private RecruiterStatsService recruiterStatsService;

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
    void getStats_withoutToken_returns401() throws Exception {
        mockMvc.perform(get("/api/v1/recruiter/stats"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.status").value(401));
    }

    @Test
    void getStats_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/recruiter/stats")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getStats_whenAdminRole_returns403() throws Exception {
        mockUser("admin-token", "admin@example.com", "ADMIN");

        mockMvc.perform(get("/api/v1/recruiter/stats")
                        .header("Authorization", "Bearer admin-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void getStats_whenRecruiterRole_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        LocalDate today = LocalDate.now();
        RecruiterStatsResponse response = new RecruiterStatsResponse(
                2L,
                1L,
                5L,
                2L,
                List.of(
                        new JobApplicationStat(10L, "Backend Engineer", 5L),
                        new JobApplicationStat(11L, "QA Engineer", 0L)
                ),
                List.of(
                        new ApplicationStatusCount(ApplicationStatus.APPLIED, 3L),
                        new ApplicationStatusCount(ApplicationStatus.SHORTLISTED, 2L)
                ),
                List.of(new DailyApplicationCount(today, 1L))
        );
        when(recruiterStatsService.getRecruiterStats("recruiter@example.com")).thenReturn(response);

        mockMvc.perform(get("/api/v1/recruiter/stats")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.totalJobs").value(2))
                .andExpect(jsonPath("$.openJobs").value(1))
                .andExpect(jsonPath("$.totalApplications").value(5))
                .andExpect(jsonPath("$.shortlistedCount").value(2))
                .andExpect(jsonPath("$.applicationsPerJob[0].jobId").value(10))
                .andExpect(jsonPath("$.applicationsPerJob[0].jobTitle").value("Backend Engineer"))
                .andExpect(jsonPath("$.applicationsPerJob[0].count").value(5))
                .andExpect(jsonPath("$.applicationsPerJob[1].count").value(0))
                .andExpect(jsonPath("$.applicationsByStatus[0].status").value("APPLIED"))
                .andExpect(jsonPath("$.applicationsByStatus[1].status").value("SHORTLISTED"))
                .andExpect(jsonPath("$.applicationsOverTime[0].date").value(today.toString()))
                .andExpect(jsonPath("$.applicationsOverTime[0].count").value(1));

        verify(recruiterStatsService).getRecruiterStats("recruiter@example.com");
    }
}
