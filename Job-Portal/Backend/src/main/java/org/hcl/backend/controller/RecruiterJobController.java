package org.hcl.backend.controller;

import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.RecruiterJobResponse;
import org.hcl.backend.service.JobService;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/recruiter/jobs")
public class RecruiterJobController {
    private final JobService jobService;

    public RecruiterJobController(JobService jobService) {
        this.jobService = jobService;
    }

    @GetMapping
    public ResponseEntity<PageResponse<RecruiterJobResponse>> getMyJobs(Authentication authentication, @ParameterObject @PageableDefault(size = 10,sort = "createdAt", direction = Sort.Direction.DESC)Pageable pageable){
        String email = authentication.getName();
        return ResponseEntity.ok(jobService.getRecruiterJobs(email,pageable));
    }
}
