package org.hcl.backend.mapper;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.ApplicationResponse;
import org.hcl.backend.dto.RecruiterApplicantResponse;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.Resume;
import org.hcl.backend.entity.User;
import org.springframework.stereotype.Component;

@Component
public class ApplicationMapper {
    public Application toEntity(Job job, User candidate, Resume resume, ApplicationRequest request) {
        Application application = new Application();
        application.setJob(job);
        application.setCandidate(candidate);
        application.setResume(resume);
        application.setCoverNote(request.coverNote());
        application.setAiConsent(Boolean.TRUE.equals(request.aiConsent()));
        return application;
    }

    public ApplicationResponse toResponse(Application application) {
        Resume resume = application.getResume();
        return new ApplicationResponse(
                application.getId(),
                application.getJob().getId(),
                application.getJob().getTitle(),
                application.getJob().getCompany().getName(),
                application.getStatus(),
                application.getCoverNote(),
                application.getAppliedAt(),
                resume != null ? resume.getId() : null,
                resume != null ? resume.getOriginalFileName() : null
        );
    }

    public RecruiterApplicantResponse toApplicantResponse(Application application) {
        Resume resume = application.getResume();
        User candidate = application.getCandidate();
        boolean hasCandidatePhoto = candidate != null
                && candidate.getPhotoFileName() != null
                && !candidate.getPhotoFileName().isBlank();
        return new RecruiterApplicantResponse(
                application.getId(),
                candidate.getFullName(),
                candidate.getEmail(),
                application.getStatus(),
                application.getCoverNote(),
                application.getRecruiterNote(),
                application.getAppliedAt(),
                resume != null ? resume.getId() : null,
                resume != null ? resume.getOriginalFileName() : null,
                hasCandidatePhoto,
                application.isAiConsent()
        );
    }
}
