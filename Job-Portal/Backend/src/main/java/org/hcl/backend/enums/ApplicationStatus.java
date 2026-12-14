package org.hcl.backend.enums;

import java.util.Set;

public enum ApplicationStatus {
    APPLIED, UNDER_REVIEW, SHORTLISTED, INTERVIEW, OFFERED, HIRED, REJECTED, WITHDRAWN;
    public boolean canTransitionTo(ApplicationStatus next) {
        return switch (this) {
            case APPLIED -> Set.of(UNDER_REVIEW, REJECTED, WITHDRAWN).contains(next);
            case UNDER_REVIEW -> Set.of(SHORTLISTED, REJECTED, WITHDRAWN).contains(next);
            case SHORTLISTED -> Set.of(INTERVIEW, REJECTED, WITHDRAWN).contains(next);
            case INTERVIEW -> Set.of(OFFERED, REJECTED, WITHDRAWN).contains(next);
            case OFFERED -> Set.of(HIRED, REJECTED, WITHDRAWN).contains(next);
            case HIRED, REJECTED, WITHDRAWN -> false;
        };
    }
}
