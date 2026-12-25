package org.hcl.backend.mapper;

import org.hcl.backend.dto.ResumeResponse;
import org.hcl.backend.entity.Resume;
import org.springframework.stereotype.Component;

@Component
public class ResumeMapper {
    public ResumeResponse toResponse(Resume resume) {
        return new ResumeResponse(
                resume.getId(),
                resume.getOriginalFileName(),
                resume.getFileSize(),
                resume.getUploadedAt()
        );
    }
}
