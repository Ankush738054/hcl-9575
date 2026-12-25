package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.dto.CompanySaveResult;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
import org.hcl.backend.service.CompanyService;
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

@WebMvcTest(CompanyController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class CompanyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @MockitoBean
    private CompanyService companyService;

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
    void getMyCompany_whenRecruiterRole_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        CompanyResponse response = new CompanyResponse(5L, "Acme Corp", "Tech company", "https://acme.example.com", "Bangalore", null, null);
        when(companyService.getMyCompany("recruiter@example.com")).thenReturn(response);

        mockMvc.perform(get("/api/v1/recruiters/me/company")
                        .header("Authorization", "Bearer recruiter-token"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(5))
                .andExpect(jsonPath("$.name").value("Acme Corp"));
    }

    @Test
    void saveMyCompany_whenCreated_returns201() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        CompanyRequest request = new CompanyRequest("Acme Corp", "Tech company", "https://acme.example.com", "Bangalore");
        CompanyResponse response = new CompanyResponse(5L, "Acme Corp", "Tech company", "https://acme.example.com", "Bangalore", null, null);
        when(companyService.saveMyCompany(eq("recruiter@example.com"), any(CompanyRequest.class)))
                .thenReturn(new CompanySaveResult(response, true));

        mockMvc.perform(put("/api/v1/recruiters/me/company")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(5));
    }

    @Test
    void saveMyCompany_whenUpdated_returns200() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        CompanyRequest request = new CompanyRequest("Acme Updated", "Product company", "https://acme.example.com", "Pune");
        CompanyResponse response = new CompanyResponse(5L, "Acme Updated", "Product company", "https://acme.example.com", "Pune", null, null);
        when(companyService.saveMyCompany(eq("recruiter@example.com"), any(CompanyRequest.class)))
                .thenReturn(new CompanySaveResult(response, false));

        mockMvc.perform(put("/api/v1/recruiters/me/company")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Acme Updated"));
    }

    @Test
    void saveMyCompany_whenInvalidBody_returns400() throws Exception {
        mockUser("recruiter-token", "recruiter@example.com", "RECRUITER");
        CompanyRequest request = new CompanyRequest("", "Tech company", "https://acme.example.com", "Bangalore");

        mockMvc.perform(put("/api/v1/recruiters/me/company")
                        .header("Authorization", "Bearer recruiter-token")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.fieldErrors[0].field").value("name"));
    }

    @Test
    void getMyCompany_whenCandidateRole_returns403() throws Exception {
        mockUser("candidate-token", "candidate@example.com", "CANDIDATE");

        mockMvc.perform(get("/api/v1/recruiters/me/company")
                        .header("Authorization", "Bearer candidate-token"))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.status").value(403));
    }
}
