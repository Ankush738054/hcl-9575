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
import org.hcl.backend.service.ImageService;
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
    void getMyProfile_whenCandidateRole_returns200() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        CandidateProfileResponse response = new CandidateProfileResponse(
                1L, "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech",
                "About me", "Bangalore", "https://linkedin.com/in/alice", null, null, false, false);
        when(candidateProfileService.getMyProfile("candidate@example.com")).thenReturn(response);

        mockMvc.perform(get("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(1))
                .andExpect(jsonPath("$.headline").value("Java Dev"))
                .andExpect(jsonPath("$.location").value("Bangalore"))
                .andExpect(jsonPath("$.linkedinUrl").value("https://linkedin.com/in/alice"));
    }

    @Test
    void saveMyProfile_whenCreated_returns201() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        CandidateProfileRequest request = new CandidateProfileRequest(
                "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech",
                "About me", "Bangalore", "https://linkedin.com/in/alice", "https://github.com/alice", "");
        CandidateProfileResponse response = new CandidateProfileResponse(
                1L, "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech",
                "About me", "Bangalore", "https://linkedin.com/in/alice", "https://github.com/alice", null, false, false);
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
        CandidateProfileRequest request = new CandidateProfileRequest(
                "9876543210", "Senior Java Dev", "Java, Spring", 5, "B.Tech",
                null, null, null, null, null);
        CandidateProfileResponse response = new CandidateProfileResponse(
                1L, "9876543210", "Senior Java Dev", "Java, Spring", 5, "B.Tech",
                null, null, null, null, null, false, false);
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
        CandidateProfileRequest request = new CandidateProfileRequest(
                "123", "Java Dev", "Java", -1, "B.Tech",
                null, null, null, null, null);

        mockMvc.perform(put("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors").isArray());
    }

    @Test
    void saveMyProfile_whenInvalidUrl_returns400WithFieldError() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");
        String json = """
                {
                  "phone": "9876543210",
                  "headline": "Java Dev",
                  "linkedinUrl": "ftp://invalid.example.com"
                }
                """;

        mockMvc.perform(put("/api/v1/candidates/me")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("linkedinUrl"));
    }

    @Test
    void getMyProfile_whenRecruiterRole_returns403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");

        mockMvc.perform(get("/api/v1/candidates/me")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }

    @Test
    void uploadPhoto_whenMissingFilePart_returns400() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart(
                        org.springframework.http.HttpMethod.PUT, "/api/v1/candidates/me/photo")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isBadRequest());
    }

    @Test
    void uploadPhoto_whenNotMultipart_returns415() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(put("/api/v1/candidates/me/photo")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{}"))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void candidateImageEndpoints_whenRecruiterRole_return403() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");

        mockMvc.perform(get("/api/v1/candidates/me/photo")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/v1/candidates/me/cover")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isForbidden());
    }
}
