package org.hcl.backend.dto;

import org.hcl.backend.enums.ApplicationStatus;

public record ApplicationStatusCount(
        ApplicationStatus status,
        long count
) {
}
