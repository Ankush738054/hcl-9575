package org.hcl.backend;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.StatusUpdateRequest;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.enums.Role;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Testcontainers
class JobPortalIntegrationTest {

    @Container
    static MySQLContainer mysql = new MySQLContainer("mysql:8.0");

    @DynamicPropertySource
    static void configureProperties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", mysql::getJdbcUrl);
        registry.add("spring.datasource.username", mysql::getUsername);
        registry.add("spring.datasource.password", mysql::getPassword);
        registry.add("spring.jpa.hibernate.ddl-auto", () -> "create-drop");
    }

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private ApplicationRepository applicationRepository;

    @Autowired
    private JobRepository jobRepository;

    @Autowired
    private CompanyRepository companyRepository;

    @Autowired
    private UserRepository userRepository;

    @BeforeEach
    void cleanUp() {
        applicationRepository.deleteAll();
        jobRepository.deleteAll();
        companyRepository.deleteAll();
        userRepository.deleteAll();
    }

    private String registerAndLogin(Role role, String fullName, String email, String password) throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(role, fullName, email, password);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());
        LoginRequest loginRequest = new LoginRequest(email, password);
        String body = mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(loginRequest)))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        JsonNode json = objectMapper.readTree(body);
        return json.get("token").asText();
    }

    private Long createCompanyAndJob(String recruiterToken, String title, String location) throws Exception {
        CompanyRequest companyRequest = new CompanyRequest("Acme Corp", "Software company", "https://acme.example.com", location);
        mockMvc.perform(put("/api/v1/recruiters/me/company")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(companyRequest)))
                .andExpect(status().isCreated());
        return createJob(recruiterToken, title, location);
    }

    private Long createJob(String recruiterToken, String title, String location) throws Exception {
        JobRequest jobRequest = new JobRequest(
                title,
                "Backend engineering role",
                location,
                JobType.FULL_TIME,
                new BigDecimal("50000"),
                new BigDecimal("100000"),
                2,
                "Java, Spring Boot",
                LocalDate.now().plusDays(14)
        );
        String body = mockMvc.perform(post("/api/v1/jobs")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(jobRequest)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    @Test
    void register_whenValidAndDuplicate_createsUserAndRejectsDuplicate() throws Exception {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", "alice@example.com", "password123");

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("alice@example.com"))
                .andExpect(jsonPath("$.role").value("CANDIDATE"));
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(request)))
                .andExpect(status().isConflict());

        assertThat(userRepository.existsByEmail("alice@example.com")).isTrue();
    }

    @Test
    void login_whenValidAndWrongPassword_returnsTokenAndRejectsInvalid() throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(Role.CANDIDATE, "Bob", "bob@example.com", "password123");
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());
        LoginRequest validLogin = new LoginRequest("bob@example.com", "password123");
        LoginRequest wrongLogin = new LoginRequest("bob@example.com", "wrongpass");

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validLogin)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty())
                .andExpect(jsonPath("$.user.email").value("bob@example.com"));
        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(wrongLogin)))
                .andExpect(status().isUnauthorized());
    }

    @Test
    void apply_whenOpenJob_createsApplicationAndRejectsDuplicate() throws Exception {
        String recruiterToken = registerAndLogin(Role.RECRUITER, "Recruiter", "recruiter@example.com", "password123");
        Long jobId = createCompanyAndJob(recruiterToken, "Java Developer", "Bangalore");
        String candidateToken = registerAndLogin(Role.CANDIDATE, "Candidate", "candidate@example.com", "password123");
        ApplicationRequest applyRequest = new ApplicationRequest("Looking forward to joining");

        mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.jobId").value(jobId))
                .andExpect(jsonPath("$.status").value("APPLIED"));
        mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyRequest)))
                .andExpect(status().isConflict());

        assertThat(applicationRepository.count()).isEqualTo(1L);
    }

    @Test
    void updateStatus_whenRecruiterUpdatesApplication_updatesAndRejectsInvalidTransition() throws Exception {
        String recruiterToken = registerAndLogin(Role.RECRUITER, "Recruiter", "recruiter@example.com", "password123");
        Long jobId = createCompanyAndJob(recruiterToken, "Java Developer", "Bangalore");
        String candidateToken = registerAndLogin(Role.CANDIDATE, "Candidate", "candidate@example.com", "password123");
        ApplicationRequest applyRequest = new ApplicationRequest("Cover note");
        String applyBody = mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyRequest)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        Long applicationId = objectMapper.readTree(applyBody).get("id").asLong();
        StatusUpdateRequest validUpdate = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Good match");
        StatusUpdateRequest invalidUpdate = new StatusUpdateRequest(ApplicationStatus.HIRED, "Skip steps");

        mockMvc.perform(patch("/api/v1/applications/" + applicationId + "/status")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(validUpdate)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UNDER_REVIEW"))
                .andExpect(jsonPath("$.recruiterNote").value("Good match"));
        mockMvc.perform(patch("/api/v1/applications/" + applicationId + "/status")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(invalidUpdate)))
                .andExpect(status().isConflict());

        assertThat(applicationRepository.findById(applicationId)).isPresent()
                .get()
                .extracting("status")
                .isEqualTo(ApplicationStatus.UNDER_REVIEW);
    }

    @Test
    void searchJobs_whenFilteredWithPagination_returnsMatchingPage() throws Exception {
        String recruiterToken = registerAndLogin(Role.RECRUITER, "Recruiter", "recruiter@example.com", "password123");
        createCompanyAndJob(recruiterToken, "Senior Java Engineer", "Bangalore");
        createJob(recruiterToken, "Junior Java Engineer", "Bangalore");
        createJob(recruiterToken, "Python Engineer", "Delhi");

        mockMvc.perform(get("/api/v1/jobs")
                        .param("keyword", "Java")
                        .param("location", "Bangalore")
                        .param("page", "0")
                        .param("size", "1"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content.length()").value(1))
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(1))
                .andExpect(jsonPath("$.totalElements").value(2))
                .andExpect(jsonPath("$.totalPages").value(2))
                .andExpect(jsonPath("$.last").value(false));
    }

    @Test
    void withdraw_whenCandidateAppliesAndWithdraws_persistsWithdrawnStatus() throws Exception {
        String recruiterToken = registerAndLogin(Role.RECRUITER, "Recruiter", "recruiter@example.com", "password123");
        Long jobId = createCompanyAndJob(recruiterToken, "Java Developer", "Bangalore");
        String candidateToken = registerAndLogin(Role.CANDIDATE, "Candidate", "candidate@example.com", "password123");
        ApplicationRequest applyRequest = new ApplicationRequest("Cover note");
        String applyBody = mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyRequest)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        Long applicationId = objectMapper.readTree(applyBody).get("id").asLong();

        mockMvc.perform(patch("/api/v1/applications/" + applicationId + "/withdraw")
                        .header("Authorization", "Bearer " + candidateToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("WITHDRAWN"));

        assertThat(applicationRepository.findById(applicationId)).isPresent()
                .get()
                .extracting("status")
                .isEqualTo(ApplicationStatus.WITHDRAWN);
    }

    @Test
    void updateStatus_whenRecruiterUpdatesWithNote_reloadsPersistedStatusAndNoteFromDb() throws Exception {
        String recruiterToken = registerAndLogin(Role.RECRUITER, "Recruiter", "recruiter@example.com", "password123");
        Long jobId = createCompanyAndJob(recruiterToken, "Java Developer", "Bangalore");
        String candidateToken = registerAndLogin(Role.CANDIDATE, "Candidate", "candidate@example.com", "password123");
        ApplicationRequest applyRequest = new ApplicationRequest("Cover note");
        String applyBody = mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyRequest)))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        Long applicationId = objectMapper.readTree(applyBody).get("id").asLong();
        StatusUpdateRequest updateRequest = new StatusUpdateRequest(ApplicationStatus.UNDER_REVIEW, "Strong Java skills");

        mockMvc.perform(patch("/api/v1/applications/" + applicationId + "/status")
                        .header("Authorization", "Bearer " + recruiterToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(updateRequest)))
                .andExpect(status().isOk());

        assertThat(applicationRepository.findById(applicationId)).isPresent()
                .get()
                .satisfies(saved -> {
                    assertThat(saved.getStatus()).isEqualTo(ApplicationStatus.UNDER_REVIEW);
                    assertThat(saved.getRecruiterNote()).isEqualTo("Strong Java skills");
                });
    }
}
