package org.hcl.backend.service;

import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterJobResponse;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.enums.Role;
import org.springframework.data.domain.Pageable;

public interface JobService {
    JobResponse createJob(String email, JobRequest request);
    JobResponse updateJob(Long id, String email, JobRequest request);
    JobResponse closeJob(Long id, String email, Role role);
    JobResponse getJobById(Long id);
    PageResponse<JobResponse> searchJobs(String keyword, String location, JobType jobType, Pageable pageable);
    PageResponse<RecruiterJobResponse> getRecruiterJobs(String email, Pageable pageable);
}
