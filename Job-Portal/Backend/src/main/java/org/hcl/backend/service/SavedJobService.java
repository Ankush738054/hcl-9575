// Service interface for managing candidate saved jobs.
package org.hcl.backend.service;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.SavedJobResponse;
import org.springframework.data.domain.Pageable;

import java.util.List;

public interface SavedJobService {
    SavedJobResponse saveJob(String email, Long jobId);

    MessageResponse unsaveJob(String email, Long jobId);

    PageResponse<SavedJobResponse> getMySavedJobs(String email, Pageable pageable);

    List<Long> getSavedJobIds(String email);
}
