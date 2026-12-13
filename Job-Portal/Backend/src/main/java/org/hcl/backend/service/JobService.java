package org.hcl.backend.service;

import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;

public interface JobService {
    JobResponse createJob(String email, JobRequest request);
    JobResponse updateJob(Long id, String email, JobRequest request);
    JobResponse closeJob(Long id, String email, Role role);
    JobResponse getJobById(Long id);
}
