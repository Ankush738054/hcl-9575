package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.entity.Job;
import org.hcl.backend.enums.Role;
import org.hcl.backend.service.JobService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/jobs")
public class JobController {
    private final JobService jobService;

    public JobController(JobService jobService) {
        this.jobService = jobService;
    }

    public Role extractRole(Authentication authentication){
        String authority = authentication.getAuthorities().iterator().next().getAuthority();
        return Role.valueOf(authority.replace("ROLE_", ""));
    }


    @PostMapping
    public ResponseEntity<JobResponse> createJob(Authentication authentication, @Valid @RequestBody JobRequest request){
        String email = authentication.getName();
        return ResponseEntity.status(HttpStatus.CREATED).body(jobService.createJob(email, request));
    }

    @PutMapping("/{id}")
    public ResponseEntity<JobResponse> updateJob(@PathVariable Long id, Authentication authentication, @Valid @RequestBody JobRequest request){
        String email = authentication.getName();
        return ResponseEntity.ok(jobService.updateJob(id,email,request));
    }

    @PatchMapping("/{id}/close")
    public ResponseEntity<JobResponse> closeJob(@PathVariable Long id, Authentication authentication){
        String email = authentication.getName();
        Role role = extractRole(authentication);
        return ResponseEntity.ok(jobService.closeJob(id, email, role));
    }

    @GetMapping("/{id}")
    public ResponseEntity<JobResponse> getJob(@PathVariable Long id){
        return ResponseEntity.ok(jobService.getJobById(id));
    }
}
