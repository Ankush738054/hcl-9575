package org.hcl.backend.config;

import org.hcl.backend.security.JwtAccessDeniedHandler;
import org.hcl.backend.security.JwtAuthenticationEntryPoint;
import org.hcl.backend.security.JwtAuthenticationFilter;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.authentication.UsernamePasswordAuthenticationFilter;
import org.springframework.web.cors.CorsConfiguration;
import org.springframework.web.cors.CorsConfigurationSource;
import org.springframework.web.cors.UrlBasedCorsConfigurationSource;

import java.util.List;

@Configuration
public class SecurityConfig {
    private final JwtAuthenticationFilter jwtAuthenticationFilter;
    private final JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint;
    private final JwtAccessDeniedHandler jwtAccessDeniedHandler;

    public SecurityConfig(JwtAuthenticationFilter jwtAuthenticationFilter, JwtAuthenticationEntryPoint jwtAuthenticationEntryPoint, JwtAccessDeniedHandler jwtAccessDeniedHandler) {
        this.jwtAuthenticationFilter = jwtAuthenticationFilter;
        this.jwtAuthenticationEntryPoint = jwtAuthenticationEntryPoint;
        this.jwtAccessDeniedHandler = jwtAccessDeniedHandler;
    }

    @Bean
    public PasswordEncoder passwordEncoder(){
        return new BCryptPasswordEncoder();
    }

    @Bean
    public CorsConfigurationSource corsConfigurationSource(@Value("${app.cors.allowed-origin:http://localhost:5173}") String allowedOrigin){
        CorsConfiguration corsConfiguration = new CorsConfiguration();
        corsConfiguration.setAllowedOrigins(List.of(allowedOrigin));
        corsConfiguration.setAllowedMethods(List.of("GET","POST","PUT","PATCH","DELETE","OPTIONS"));
        corsConfiguration.setAllowedHeaders(List.of("Authorization","Content-Type"));
        corsConfiguration.setMaxAge(3600L);
        UrlBasedCorsConfigurationSource urlBasedCorsConfigurationSource = new UrlBasedCorsConfigurationSource();
        urlBasedCorsConfigurationSource.registerCorsConfiguration("/**", corsConfiguration);
        return urlBasedCorsConfigurationSource;
    }

    @Bean
    public SecurityFilterChain securityFilterChain(HttpSecurity httpSecurity) throws Exception{
        httpSecurity
                .cors(Customizer.withDefaults())
                .csrf(csrfConfig->csrfConfig.disable())
                .sessionManagement(session -> session.sessionCreationPolicy(SessionCreationPolicy.STATELESS))
                .authorizeHttpRequests(auth -> auth
                        .requestMatchers("/api/v1/auth/**").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/jobs", "/api/v1/jobs/{id}").permitAll()
                        .requestMatchers(HttpMethod.GET, "/api/v1/companies/{id}/logo", "/api/v1/companies/{id}/cover").permitAll()
                        .requestMatchers( "/v3/api-docs/**","/swagger-ui/**","/swagger-ui.html").permitAll()
                        .requestMatchers("/api/v1/admin/**").hasRole("ADMIN")
                        .requestMatchers(HttpMethod.POST, "/api/v1/candidates/me/resumes").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/candidates/me/resumes").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/candidates/me/resumes/{id}/download").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.POST, "/api/v1/candidates/me/resumes/{id}/analysis").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/candidates/me/resumes/{id}/analysis").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/candidates/me/resumes/{id}").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/candidates/me/photo", "/api/v1/candidates/me/cover").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/candidates/me/photo", "/api/v1/candidates/me/cover").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/candidates/me/photo", "/api/v1/candidates/me/cover").hasRole("CANDIDATE")
                        .requestMatchers("/api/v1/candidates/**","/api/v1/applications/me").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.POST,"/api/v1/jobs/*/applications").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/applications/{id}/withdraw").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/recruiters/me/profile").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/recruiters/me/profile").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.PUT, "/api/v1/recruiters/me/photo", "/api/v1/recruiters/me/company/logo", "/api/v1/recruiters/me/company/cover").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.GET, "/api/v1/recruiters/me/photo").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/recruiters/me/photo", "/api/v1/recruiters/me/company/logo", "/api/v1/recruiters/me/company/cover").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.GET, "/api/v1/recruiter/stats").hasRole("RECRUITER")
                        .requestMatchers("/api/v1/recruiters/**","/api/v1/recruiter/**").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.POST, "/api/v1/jobs").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.PUT,"/api/v1/jobs/*").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.GET,"/api/v1/jobs/*/applications").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.POST, "/api/v1/jobs/{jobId}/ranking").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.GET, "/api/v1/jobs/{jobId}/ranking").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.POST, "/api/v1/jobs/{jobId}/ranking/confirm").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.GET, "/api/v1/applications/{id}/resume").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.GET, "/api/v1/applications/{id}/candidate-photo", "/api/v1/applications/{id}/candidate-cover").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.PATCH,"/api/v1/applications/*/status").hasRole("RECRUITER")
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/jobs/*/close").hasAnyRole("RECRUITER", "ADMIN")
                        .requestMatchers(HttpMethod.GET, "/api/v1/notifications", "/api/v1/notifications/unread-count").authenticated()
                        .requestMatchers(HttpMethod.PATCH, "/api/v1/notifications/{id}/read", "/api/v1/notifications/read-all").authenticated()
                        .requestMatchers(HttpMethod.POST, "/api/v1/saved-jobs/{jobId}").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.DELETE, "/api/v1/saved-jobs/{jobId}").hasRole("CANDIDATE")
                        .requestMatchers(HttpMethod.GET, "/api/v1/saved-jobs", "/api/v1/saved-jobs/ids").hasRole("CANDIDATE")
                        .anyRequest().authenticated()
                )
                .exceptionHandling(ex -> ex.authenticationEntryPoint(jwtAuthenticationEntryPoint).accessDeniedHandler(jwtAccessDeniedHandler))
                .addFilterBefore(jwtAuthenticationFilter, UsernamePasswordAuthenticationFilter.class);
        return httpSecurity.build();
    }
}
