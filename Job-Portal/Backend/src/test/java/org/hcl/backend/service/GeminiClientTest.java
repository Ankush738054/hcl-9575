package org.hcl.backend.service;

import org.hcl.backend.dto.GeminiAnalysisResult;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.GeminiException;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.ObjectMapper;

import java.io.IOException;
import java.net.http.HttpTimeoutException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.header;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.jsonPath;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.method;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withException;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class GeminiClientTest {

    private static final String TEST_API_KEY = "test-secret-api-key-value";
    private static final String TEST_MODEL = "gemini-3.8-flash";
    private static final String EXPECTED_URL =
            "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent";
    private static final String SAMPLE_RESUME = "Java Spring Boot developer with 4 years of experience";
    private static final String SAMPLE_JOB = "Looking for Java, Spring Boot, and Kubernetes engineer";

    private MockRestServiceServer mockServer;
    private ObjectMapper objectMapper;
    private GeminiClient geminiClient;

    @BeforeEach
    void setUp() {
        objectMapper = new ObjectMapper();
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        mockServer = MockRestServiceServer.bindTo(builder).build();
        geminiClient = new GeminiClient(builder.build(), objectMapper, TEST_API_KEY, TEST_MODEL);
    }

    private String geminiEnvelope(String innerJson) {
        return """
                {
                  "candidates": [
                    {
                      "content": {
                        "parts": [
                          { "text": %s }
                        ]
                      }
                    }
                  ]
                }
                """.formatted(objectMapper.writeValueAsString(innerJson));
    }

    @Test
    void analyzeResumeWithJobReturnsParsedResultAndSendsExpectedRequest() {
        String inner = """
                {
                  "score": 82,
                  "strengths": "Strong Java and Spring Boot background.",
                  "missingSkills": "Kubernetes",
                  "suggestions": "Add container orchestration projects."
                }
                """;
        mockServer.expect(requestTo(EXPECTED_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", TEST_API_KEY))
                .andExpect(jsonPath("$.generationConfig.responseMimeType").value("application/json"))
                .andExpect(jsonPath("$.generationConfig.thinkingConfig.thinkingLevel").value("medium"))
                .andExpect(jsonPath("$.contents[0].parts[0].text").isString())
                .andRespond(withSuccess(geminiEnvelope(inner), MediaType.APPLICATION_JSON));

        GeminiAnalysisResult result = geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB);

        assertThat(result.score()).isEqualTo(82);
        assertThat(result.strengths()).isEqualTo("Strong Java and Spring Boot background.");
        assertThat(result.missingSkills()).isEqualTo("Kubernetes");
        assertThat(result.suggestions()).isEqualTo("Add container orchestration projects.");
        mockServer.verify();
    }

    @Test
    void analyzeResumeWithoutJobDescriptionSucceeds() {
        String inner = """
                {
                  "score": 75,
                  "strengths": "Clear backend experience.",
                  "missingSkills": "None",
                  "suggestions": "Quantify impact metrics."
                }
                """;
        mockServer.expect(requestTo(EXPECTED_URL))
                .andExpect(method(HttpMethod.POST))
                .andExpect(header("x-goog-api-key", TEST_API_KEY))
                .andRespond(withSuccess(geminiEnvelope(inner), MediaType.APPLICATION_JSON));

        GeminiAnalysisResult result = geminiClient.analyzeResume(SAMPLE_RESUME, null);

        assertThat(result.score()).isEqualTo(75);
        assertThat(result.missingSkills()).isEqualTo("None");
        mockServer.verify();
    }

    @Test
    void missingApiKeyThrowsServiceUnavailableWithoutCallingServer() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiClient unconfigured = new GeminiClient(builder.build(), objectMapper, "   ", TEST_MODEL);

        assertThatThrownBy(() -> unconfigured.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.SERVICE_UNAVAILABLE))
                .hasMessageNotContaining(SAMPLE_RESUME);

        server.verify();
    }

    @Test
    void blankResumeTextThrowsBadRequest() {
        assertThatThrownBy(() -> geminiClient.analyzeResume("   ", SAMPLE_JOB))
                .isInstanceOf(BadRequestException.class);
        mockServer.verify();
    }

    @Test
    void rateLimitReturnsTooManyRequestsException() {
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS)
                        .body("quota exceeded for " + TEST_API_KEY));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.TOO_MANY_REQUESTS))
                .hasMessageNotContaining(TEST_API_KEY)
                .hasMessageNotContaining(SAMPLE_RESUME);

        mockServer.verify();
    }

    @Test
    void timeoutReturnsGatewayTimeoutException() {
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withException(new HttpTimeoutException("request timed out")));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.GATEWAY_TIMEOUT))
                .hasMessageNotContaining(TEST_API_KEY)
                .hasMessageNotContaining(SAMPLE_RESUME);

        mockServer.verify();
    }

    @Test
    void connectionFailureReturnsBadGatewayException() {
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withException(new IOException("connection refused")));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY));

        mockServer.verify();
    }

    @Test
    void upstreamServerErrorReturnsBadGatewayWithoutLeakingKey() {
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withStatus(HttpStatus.INTERNAL_SERVER_ERROR)
                        .body("internal error " + TEST_API_KEY + " " + SAMPLE_RESUME));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY))
                .hasMessageNotContaining(TEST_API_KEY)
                .hasMessageNotContaining(SAMPLE_RESUME);

        mockServer.verify();
    }

    @Test
    void malformedResponseEnvelopeThrowsBadGateway() {
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withSuccess("{\"candidates\":[]}", MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY));

        mockServer.verify();
    }

    @Test
    void nonJsonCandidateTextThrowsBadGateway() {
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withSuccess(geminiEnvelope("not json at all"), MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY));

        mockServer.verify();
    }

    @Test
    void outOfRangeScoreThrowsBadGateway() {
        String inner = """
                {
                  "score": 105,
                  "strengths": "Good Java skills.",
                  "missingSkills": "None",
                  "suggestions": "Keep it concise."
                }
                """;
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withSuccess(geminiEnvelope(inner), MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY));

        mockServer.verify();
    }

    @Test
    void nonIntegerScoreThrowsBadGateway() {
        String inner = """
                {
                  "score": 82.5,
                  "strengths": "Good Java skills.",
                  "missingSkills": "None",
                  "suggestions": "Keep it concise."
                }
                """;
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withSuccess(geminiEnvelope(inner), MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY));

        mockServer.verify();
    }

    @Test
    void blankStrengthsFieldThrowsBadGateway() {
        String inner = """
                {
                  "score": 60,
                  "strengths": "   ",
                  "missingSkills": "Docker",
                  "suggestions": "Add Docker experience."
                }
                """;
        mockServer.expect(requestTo(EXPECTED_URL))
                .andRespond(withSuccess(geminiEnvelope(inner), MediaType.APPLICATION_JSON));

        assertThatThrownBy(() -> geminiClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB))
                .isInstanceOf(GeminiException.class)
                .satisfies(ex -> assertThat(((GeminiException) ex).getStatus())
                        .isEqualTo(HttpStatus.BAD_GATEWAY));

        mockServer.verify();
    }

    @Test
    void mockModeReturnsSampleResultLabelledMockWithoutKeyOrServerCall() {
        RestClient.Builder builder = RestClient.builder()
                .baseUrl("https://generativelanguage.googleapis.com");
        MockRestServiceServer server = MockRestServiceServer.bindTo(builder).build();
        GeminiClient mockClient = new GeminiClient(builder.build(), objectMapper, "", TEST_MODEL, "medium", true);

        GeminiAnalysisResult result = mockClient.analyzeResume(SAMPLE_RESUME, SAMPLE_JOB);

        assertThat(result.score()).isBetween(0, 100);
        assertThat(result.strengths()).contains("MOCK");
        assertThat(result.missingSkills()).contains("MOCK");
        assertThat(result.suggestions()).contains("MOCK");
        server.verify();
    }
}
