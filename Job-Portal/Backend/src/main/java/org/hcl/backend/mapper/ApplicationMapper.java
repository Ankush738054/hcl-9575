package org.hcl.backend.mapper;

import org.hcl.backend.dto.ApplicationRequest;
import org.hcl.backend.dto.ApplicationResponse;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.springframework.stereotype.Component;

@Component
public class ApplicationMapper {
    public Application toEntity(Job job, User candidate, ApplicationRequest request){
        Application application = new Application();
        application.setJob(job);
        application.setCandidate(candidate);
        application.setCoverNote(request.coverNote());
        return application;
    }
    public ApplicationResponse toResponse(Application application){
        return new ApplicationResponse(
                application.getId(),
                application.getJob().getId(),
                application.getJob().getTitle(),
                application.getJob().getCompany().getName(),
                application.getStatus(),
                application.getCoverNote(),
                application.getAppliedAt()
        );
    }
}
