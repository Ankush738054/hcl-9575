// Mapper converting SavedJob entities to SavedJobResponse DTOs.
package org.hcl.backend.mapper;

import org.hcl.backend.dto.SavedJobResponse;
import org.hcl.backend.entity.SavedJob;
import org.springframework.stereotype.Component;

@Component
public class SavedJobMapper {

    private final JobMapper jobMapper;

    public SavedJobMapper(JobMapper jobMapper) {
        this.jobMapper = jobMapper;
    }

    public SavedJobResponse toResponse(SavedJob savedJob) {
        return new SavedJobResponse(
                jobMapper.toResponse(savedJob.getJob()),
                savedJob.getCreatedAt()
        );
    }
}
