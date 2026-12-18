package org.hcl.backend.enums;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class ApplicationStatusTest {
    @Test
    void applied_canMoveToUnderReview(){
        ApplicationStatus current = ApplicationStatus.APPLIED;
        ApplicationStatus next = ApplicationStatus.UNDER_REVIEW;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isTrue();
    }

    @Test
    void applied_cannotMoveToHired(){
        ApplicationStatus current = ApplicationStatus.APPLIED;
        ApplicationStatus next = ApplicationStatus.HIRED;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isFalse();
    }

    @Test
    void hired_cannotMoveToRejected(){
        ApplicationStatus current = ApplicationStatus.HIRED;
        ApplicationStatus next = ApplicationStatus.REJECTED;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isFalse();
    }

    @Test
    void underReview_canMoveToWithdrawn(){
        ApplicationStatus current = ApplicationStatus.UNDER_REVIEW;
        ApplicationStatus next = ApplicationStatus.WITHDRAWN;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isTrue();
    }

    @Test
    void rejected_cannotMoveToUnderReview(){
        ApplicationStatus current = ApplicationStatus.REJECTED;
        ApplicationStatus next = ApplicationStatus.UNDER_REVIEW;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isFalse();
    }

    @Test
    void withdrawn_cannotMoveToApplied(){
        ApplicationStatus current = ApplicationStatus.WITHDRAWN;
        ApplicationStatus next = ApplicationStatus.APPLIED;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isFalse();
    }

    @Test
    void shortlisted_canMoveToInterview(){
        ApplicationStatus current = ApplicationStatus.SHORTLISTED;
        ApplicationStatus next = ApplicationStatus.INTERVIEW;

        boolean allowed = current.canTransitionTo(next);

        assertThat(allowed).isTrue();
    }
}
