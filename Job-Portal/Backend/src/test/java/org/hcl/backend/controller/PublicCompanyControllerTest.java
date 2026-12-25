package org.hcl.backend.controller;

import org.hcl.backend.config.SecurityConfig;
import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.security.CustomUserDetailsService;
import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtUtil;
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
import org.springframework.http.MediaType;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(PublicCompanyController.class)
@Import({SecurityConfig.class, JwtAuthenticationEntryPoint.class, JwtAccessDeniedHandler.class})
@ImportAutoConfiguration({SecurityAutoConfiguration.class, ServletWebSecurityAutoConfiguration.class, SecurityFilterAutoConfiguration.class})
class PublicCompanyControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ImageService imageService;

    @MockitoBean
    private JwtUtil jwtUtil;

    @MockitoBean
    private CustomUserDetailsService customUserDetailsService;

    @Test
    void getCompanyLogo_withoutToken_returns200Image() throws Exception {
        byte[] bytes = new byte[]{(byte) 0x89, 0x50, 0x4E, 0x47};
        when(imageService.getCompanyLogo(5L)).thenReturn(new ImageDownload(new ByteArrayResource(bytes), "image/png"));

        mockMvc.perform(get("/api/v1/companies/5/logo"))
                .andExpect(status().isOk())
                .andExpect(content().contentType(MediaType.IMAGE_PNG))
                .andExpect(content().bytes(bytes));
    }

    @Test
    void getCompanyCover_whenMissing_returns404() throws Exception {
        when(imageService.getCompanyCover(5L)).thenThrow(new ResourceNotFoundException("Image not found"));

        mockMvc.perform(get("/api/v1/companies/5/cover"))
                .andExpect(status().isNotFound());
    }
}
