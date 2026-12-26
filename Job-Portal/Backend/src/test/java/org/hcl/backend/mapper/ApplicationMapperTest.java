package org.hcl.backend.mapper;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.RecruiterApplicantResponse;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.User;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ApplicationMapperTest {

    private final ApplicationMapper mapper = new ApplicationMapper();

    @Test
    void toEntity_setsAiConsentFalseWhenMissingOrFalse_andTrueWhenTrue() {
        Job job = new Job();
        User candidate = new User();
        Resume resume = new Resume();

        Application missingConsent = mapper.toEntity(job, candidate, resume, new ApplicationRequest("Hi", 1L, null));
        Application falseConsent = mapper.toEntity(job, candidate, resume, new ApplicationRequest("Hi", 1L, false));
        Application trueConsent = mapper.toEntity(job, candidate, resume, new ApplicationRequest("Hi", 1L, true));

        assertThat(missingConsent.isAiConsent()).isFalse();
        assertThat(falseConsent.isAiConsent()).isFalse();
        assertThat(trueConsent.isAiConsent()).isTrue();
    }

    @Test
    void toApplicantResponse_includesAiConsent() {
        User candidate = new User();
        candidate.setFullName("Alice");
        candidate.setEmail("alice@example.com");

        Application consented = new Application();
        consented.setCandidate(candidate);
        consented.setAiConsent(true);

        Application notConsented = new Application();
        notConsented.setCandidate(candidate);
        notConsented.setAiConsent(false);

        RecruiterApplicantResponse r1 = mapper.toApplicantResponse(consented);
        RecruiterApplicantResponse r2 = mapper.toApplicantResponse(notConsented);

        assertThat(r1.aiConsent()).isTrue();
        assertThat(r2.aiConsent()).isFalse();
    }
}
