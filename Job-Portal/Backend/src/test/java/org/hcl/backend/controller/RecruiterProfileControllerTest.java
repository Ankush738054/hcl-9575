package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.RecruiterProfileRequest;
import org.hcl.backend.dto.RecruiterProfileResponse;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.ImageService;
import org.hcl.backend.service.RecruiterProfileService;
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

@WebMvcTest(RecruiterProfileController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class RecruiterProfileControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private RecruiterProfileService recruiterProfileService;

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
    void getMyProfile_whenRecruiterRole_returns200() throws Exception {
        mockUser("recruiter-token", "bob@acme.com", "RECRUITER");
        RecruiterProfileResponse response = new RecruiterProfileResponse("Bob", "bob@acme.com", "Talent Lead", false, false);
        when(recruiterProfileService.getMyProfile("bob@acme.com")).thenReturn(response);

        mockMvc.perform(get("/api/v1/recruiters/me/profile")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.fullName").value("Bob"))
                .andExpect(jsonPath("$.email").value("bob@acme.com"))
                .andExpect(jsonPath("$.designation").value("Talent Lead"));
    }

    @Test
    void updateMyProfile_whenRecruiterRole_returns200() throws Exception {
        mockUser("recruiter-token", "bob@acme.com", "RECRUITER");
        RecruiterProfileRequest request = new RecruiterProfileRequest("Hiring Manager");
        RecruiterProfileResponse response = new RecruiterProfileResponse("Bob", "bob@acme.com", "Hiring Manager", false, false);
        when(recruiterProfileService.updateMyProfile(eq("bob@acme.com"), any(RecruiterProfileRequest.class)))
                .thenReturn(response);

        mockMvc.perform(put("/api/v1/recruiters/me/profile")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.designation").value("Hiring Manager"));
    }

    @Test
    void updateMyProfile_whenDesignationTooLong_returns400() throws Exception {
        mockUser("recruiter-token", "bob@acme.com", "RECRUITER");
        RecruiterProfileRequest request = new RecruiterProfileRequest("a".repeat(101));

        mockMvc.perform(put("/api/v1/recruiters/me/profile")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("designation"));
    }

    @Test
    void profileEndpoints_whenCandidateRole_return403() throws Exception {
        mockUser("candidate-token", "alice@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/recruiters/me/profile")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden());
        mockMvc.perform(put("/api/v1/recruiters/me/profile")
                        .header("Authorization", "Bearer candidate-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"designation\":\"Lead\"}"))
                .andExpect(status().isForbidden());
    }
}
