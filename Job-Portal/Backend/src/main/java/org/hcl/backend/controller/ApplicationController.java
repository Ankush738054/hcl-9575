package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.*;
import org.hcl.backend.service.ApplicationService;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1")
public class ApplicationController {
    private final ApplicationService applicationService;

    public ApplicationController(ApplicationService applicationService) {
        this.applicationService = applicationService;
    }

    @PostMapping("jobs/{jobId}/applications")
    public ResponseEntity<ApplicationResponse> applyToJob(@PathVariable Long jobId, @Valid @RequestBody ApplicationRequest request, Authentication authentication){
        String email = authentication.getName();
        ApplicationResponse response = applicationService.apply(jobId,email,request);
        return ResponseEntity.status(HttpStatus.CREATED).body(response);
    }

    @GetMapping("/applications/me")
    public ResponseEntity<PageResponse<ApplicationResponse>> getMyApplications(Authentication authentication, @ParameterObject @PageableDefault(size = 10, sort = "appliedAt", direction = Sort.Direction.DESC) Pageable pageable){
        String email = authentication.getName();
        return ResponseEntity.ok(applicationService.getMyApplications(email,pageable));
    }

    @PatchMapping("/applications/{id}/withdraw")
    public ResponseEntity<ApplicationResponse> withdrawApplication(@PathVariable Long id, Authentication authentication){
        String email = authentication.getName();
        return ResponseEntity.ok(applicationService.withdraw(id, email));
    }

    @GetMapping("/jobs/{jobId}/applications")
    public ResponseEntity<PageResponse<RecruiterApplicantResponse>> getApplicants(@PathVariable Long jobId, Authentication authentication, @ParameterObject @PageableDefault(size = 10, sort = "appliedAt", direction = Sort.Direction.DESC) Pageable pageable){
        String email = authentication.getName();
        return ResponseEntity.ok(applicationService.getApplicantForJob(jobId,email,pageable));
    }

    @PatchMapping("/applications/{id}/status")
    public ResponseEntity<RecruiterApplicantResponse> updateStatus(@PathVariable Long id, @Valid @RequestBody StatusUpdateRequest request, Authentication authentication){
        String email = authentication.getName();
        return ResponseEntity.ok(applicationService.updateStatus(id,email,request));
    }
}
