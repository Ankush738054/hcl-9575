package org.hcl.backend.dto;

import org.springframework.core.io.Resource;

public record ImageDownload(
        Resource resource,
        String contentType
) {
}
