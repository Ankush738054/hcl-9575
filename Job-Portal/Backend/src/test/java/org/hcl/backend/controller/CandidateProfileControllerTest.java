package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.dto.CandidateProfileSaveResult;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.CandidateProfileService;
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
import tools.jackson.databind.ObjectMapper;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(CandidateProfileController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class CandidateProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private CandidateProfileService candidateProfileService;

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
    void getMyProfile_whenCandidateRole_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        CandidateProfileResponse response = new CandidateProfileResponse(1L, "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech");
        when(candidateProfileService.getMyProfile("candidate@example.com")).thenReturn(response);

        mockMvc.perform(get("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.headline").value("Java Dev"));
    }

    @Test
    void saveMyProfile_whenCreated_returns201() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        CandidateProfileRequest request = new CandidateProfileRequest("9876543210", "Java Dev", "Java, Spring", 3, "B.Tech");
        CandidateProfileResponse response = new CandidateProfileResponse(1L, "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech");
        when(candidateProfileService.saveMyProfile(eq("candidate@example.com"), any(CandidateProfileRequest.class)))
                .thenReturn(new CandidateProfileSaveResult(response, true));

        mockMvc.perform(put("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(1));
    }

    @Test
    void saveMyProfile_whenUpdated_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        CandidateProfileRequest request = new CandidateProfileRequest("9876543210", "Senior Java Dev", "Java, Spring", 5, "B.Tech");
        CandidateProfileResponse response = new CandidateProfileResponse(1L, "9876543210", "Senior Java Dev", "Java, Spring", 5, "B.Tech");
        when(candidateProfileService.saveMyProfile(eq("candidate@example.com"), any(CandidateProfileRequest.class)))
                .thenReturn(new CandidateProfileSaveResult(response, false));

        mockMvc.perform(put("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.headline").value("Senior Java Dev"));
    }

    @Test
    void saveMyProfile_whenInvalidBody_returns400() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        CandidateProfileRequest request = new CandidateProfileRequest("123", "Java Dev", "Java", -1, "B.Tech");

        mockMvc.perform(put("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void getMyProfile_whenRecruiterRole_returns403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");

        mockMvc.perform(get("/api/v1/candidates/me")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }
}
