package org.hcl.backend;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.ForgotPasswordRequest;
import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.ResetPasswordRequest;
import org.hcl.backend.dto.StatusUpdateRequest;
import org.hcl.backend.dto.VerifyEmailRequest;
import org.hcl.backend.entity.EmailVerificationOtp;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.ApplicationStatus;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.enums.Role;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.EmailVerificationOtpRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.NotificationRepository;
import org.hcl.backend.repository.PasswordResetTokenRepository;
import org.hcl.backend.repository.ResumeRepository;
import org.hcl.backend.repository.SavedJobRepository;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;
import org.testcontainers.mysql.MySQLContainer;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import java.math.BigDecimal;
import java.nio.charset.StandardCharsets;
import java.time.LocalDate;
import java.util.List;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.reset;
import static org.mockito.Mockito.verify;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.multipart;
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

    @Autowired
    private EmailVerificationOtpRepository otpRepository;

    @Autowired
    private PasswordResetTokenRepository passwordResetTokenRepository;

    @Autowired
    private ResumeRepository resumeRepository;

    @Autowired
    private NotificationRepository notificationRepository;

    @Autowired
    private SavedJobRepository savedJobRepository;

    @MockitoBean
    private JavaMailSender javaMailSender;

    @BeforeEach
    void cleanUp() {
        reset(javaMailSender);
        notificationRepository.deleteAll();
        savedJobRepository.deleteAll();
        applicationRepository.deleteAll();
        jobRepository.deleteAll();
        companyRepository.deleteAll();
        resumeRepository.deleteAll();
        otpRepository.deleteAll();
        passwordResetTokenRepository.deleteAll();
        userRepository.deleteAll();
    }

    private Long uploadResume(String candidateToken, String fileName) throws Exception {
        MockMultipartFile file = new MockMultipartFile(
                "file", fileName, "application/pdf", "%PDF-1.4 test resume".getBytes(StandardCharsets.UTF_8));
        String body = mockMvc.perform(multipart("/api/v1/candidates/me/resumes")
                        .file(file)
                        .header("Authorization", "Bearer " + candidateToken))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        return objectMapper.readTree(body).get("id").asLong();
    }

    private String extractLastOtp() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(javaMailSender, atLeastOnce()).send(captor.capture());
        List<SimpleMailMessage> messages = captor.getAllValues();
        String text = messages.get(messages.size() - 1).getText();
        Matcher matcher = Pattern.compile("\\b(\\d{6})\\b").matcher(text);
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private String extractLastResetToken() {
        ArgumentCaptor<SimpleMailMessage> captor = ArgumentCaptor.forClass(SimpleMailMessage.class);
        verify(javaMailSender, atLeastOnce()).send(captor.capture());
        List<SimpleMailMessage> messages = captor.getAllValues();
        String text = messages.get(messages.size() - 1).getText();
        Matcher matcher = Pattern.compile("token=([^\\s]+)").matcher(text);
        assertThat(matcher.find()).isTrue();
        return matcher.group(1);
    }

    private void registerAndVerify(Role role, String fullName, String email, String password) throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(role, fullName, email, password);
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());
        String otp = extractLastOtp();
        VerifyEmailRequest verifyRequest = new VerifyEmailRequest(email, otp);
        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(verifyRequest)))
                .andExpect(status().isOk());
    }

    private String registerAndLogin(Role role, String fullName, String email, String password) throws Exception {
        registerAndVerify(role, fullName, email, password);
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
        registerAndVerify(Role.CANDIDATE, "Bob", "bob@example.com", "password123");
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
        Long resumeId = uploadResume(candidateToken, "resume.pdf");
        ApplicationRequest applyRequest = new ApplicationRequest("Looking forward to joining", resumeId);

        mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(applyRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.jobId").value(jobId))
                .andExpect(jsonPath("$.status").value("APPLIED"))
                .andExpect(jsonPath("$.resumeId").value(resumeId))
                .andExpect(jsonPath("$.resumeFileName").value("resume.pdf"));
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
        Long resumeId = uploadResume(candidateToken, "resume.pdf");
        ApplicationRequest applyRequest = new ApplicationRequest("Cover note", resumeId);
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
        Long resumeId = uploadResume(candidateToken, "resume.pdf");
        ApplicationRequest applyRequest = new ApplicationRequest("Cover note", resumeId);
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
        Long resumeId = uploadResume(candidateToken, "resume.pdf");
        ApplicationRequest applyRequest = new ApplicationRequest("Cover note", resumeId);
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

    @Test
    void login_whenUnverified_checksPasswordBeforeReturningForbidden() throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(Role.CANDIDATE, "Eve", "eve@example.com", "password123");
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("eve@example.com", "wrongpass"))))
                .andExpect(status().isUnauthorized());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("eve@example.com", "password123"))))
                .andExpect(status().isForbidden());
    }

    @Test
    void verifyEmail_whenFailedAttempts_persistsAcross400AndFifthBlocksWith429() throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(Role.CANDIDATE, "Carol", "carol@example.com", "password123");
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());
        String validOtp = extractLastOtp();
        String wrongOtp = validOtp.equals("000000") ? "111111" : "000000";

        User user = userRepository.findByEmail("carol@example.com").orElseThrow();

        for (int attempt = 1; attempt <= 4; attempt++) {
            mockMvc.perform(post("/api/v1/auth/verify-email")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(objectMapper.writeValueAsString(new VerifyEmailRequest("carol@example.com", wrongOtp))))
                    .andExpect(status().isBadRequest())
                    .andExpect(jsonPath("$.message").value("Invalid or expired verification code"));

            EmailVerificationOtp saved = otpRepository.findTopByUserOrderByCreatedAtDesc(user).orElseThrow();
            assertThat(saved.getAttempts()).isEqualTo(attempt);
            assertThat(saved.isUsed()).isFalse();
        }

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VerifyEmailRequest("carol@example.com", wrongOtp))))
                .andExpect(status().isTooManyRequests());

        EmailVerificationOtp locked = otpRepository.findTopByUserOrderByCreatedAtDesc(user).orElseThrow();
        assertThat(locked.getAttempts()).isEqualTo(5);
        assertThat(locked.isUsed()).isTrue();

        mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VerifyEmailRequest("carol@example.com", validOtp))))
                .andExpect(status().isBadRequest());
    }

    @Test
    void verifyEmail_whenAlreadyVerified_returnsSameErrorAsUnknownEmail() throws Exception {
        registerAndVerify(Role.CANDIDATE, "Dan", "dan@example.com", "password123");

        String verifiedBody = mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VerifyEmailRequest("dan@example.com", "123456"))))
                .andExpect(status().isBadRequest())
                .andReturn()
                .getResponse()
                .getContentAsString();

        String unknownBody = mockMvc.perform(post("/api/v1/auth/verify-email")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new VerifyEmailRequest("nobody@example.com", "123456"))))
                .andExpect(status().isBadRequest())
                .andReturn()
                .getResponse()
                .getContentAsString();

        assertThat(objectMapper.readTree(verifiedBody).get("message").asText())
                .isEqualTo(objectMapper.readTree(unknownBody).get("message").asText());
    }

    @Test
    void register_whenMailSendingFails_stillReturns201() throws Exception {
        doThrow(new MailSendException("SMTP down")).when(javaMailSender).send(any(SimpleMailMessage.class));
        RegisterRequest registerRequest = new RegisterRequest(Role.CANDIDATE, "Fay", "fay@example.com", "password123");

        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.email").value("fay@example.com"));

        assertThat(userRepository.existsByEmail("fay@example.com")).isTrue();
    }

    @Test
    void forgotAndResetPassword_updatesPasswordAndMarksEmailVerified() throws Exception {
        RegisterRequest registerRequest = new RegisterRequest(Role.CANDIDATE, "Grace", "grace@example.com", "password123");
        mockMvc.perform(post("/api/v1/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(registerRequest)))
                .andExpect(status().isCreated());

        reset(javaMailSender);

        mockMvc.perform(post("/api/v1/auth/forgot-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ForgotPasswordRequest("grace@example.com"))))
                .andExpect(status().isOk());

        String resetToken = extractLastResetToken();

        mockMvc.perform(post("/api/v1/auth/reset-password")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ResetPasswordRequest(resetToken, "newPassword123"))))
                .andExpect(status().isOk());

        mockMvc.perform(post("/api/v1/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new LoginRequest("grace@example.com", "newPassword123"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.token").isNotEmpty());

        assertThat(userRepository.findByEmail("grace@example.com")).isPresent()
                .get()
                .extracting(User::getEmailVerified)
                .isEqualTo(true);
    }

    @Test
    void recruiter_whenCandidateSoftDeletesResume_canStillViewAndDownload() throws Exception {
        String recruiterToken = registerAndLogin(Role.RECRUITER, "Recruiter", "recruiter@example.com", "password123");
        Long jobId = createCompanyAndJob(recruiterToken, "Java Developer", "Bangalore");
        String candidateToken = registerAndLogin(Role.CANDIDATE, "Candidate", "candidate@example.com", "password123");
        Long resumeId = uploadResume(candidateToken, "cv.pdf");
        String applyBody = mockMvc.perform(post("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + candidateToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(objectMapper.writeValueAsString(new ApplicationRequest("Cover note", resumeId))))
                .andExpect(status().isCreated())
                .andReturn()
                .getResponse()
                .getContentAsString();
        Long applicationId = objectMapper.readTree(applyBody).get("id").asLong();

        mockMvc.perform(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete("/api/v1/candidates/me/resumes/" + resumeId)
                        .header("Authorization", "Bearer " + candidateToken))
                .andExpect(status().isOk());

        assertThat(resumeRepository.findById(resumeId)).isPresent()
                .get()
                .extracting("deleted")
                .isEqualTo(true);

        mockMvc.perform(get("/api/v1/jobs/" + jobId + "/applications")
                        .header("Authorization", "Bearer " + recruiterToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.content[0].resumeId").value(resumeId))
                .andExpect(jsonPath("$.content[0].resumeFileName").value("cv.pdf"));

        mockMvc.perform(get("/api/v1/applications/" + applicationId + "/resume")
                        .header("Authorization", "Bearer " + recruiterToken))
                .andExpect(status().isOk())
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content().contentType(MediaType.APPLICATION_PDF));
    }
}
