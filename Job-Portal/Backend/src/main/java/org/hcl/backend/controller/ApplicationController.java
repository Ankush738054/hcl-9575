package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.*;
import org.hcl.backend.service.ApplicationService;
import org.hcl.backend.service.ImageService;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.core.io.Resource;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/v1")
public class ApplicationController {
    private final ApplicationService applicationService;
    private final ImageService imageService;

    public ApplicationController(ApplicationService applicationService, ImageService imageService) {
        this.applicationService = applicationService;
        this.imageService = imageService;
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

    @GetMapping("/applications/{id}/resume")
    public ResponseEntity<Resource> downloadApplicantResume(@PathVariable Long id, Authentication authentication) {
        String email = authentication.getName();
        ResumeDownload download = applicationService.downloadApplicantResume(id, email);
        String safeName = download.originalFileName().replaceAll("[\\r\\n\"]", "_");
        ContentDisposition contentDisposition = ContentDisposition.attachment()
                .filename(safeName, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString())
                .body(download.resource());
    }

    @GetMapping("/applications/{id}/candidate-photo")
    public ResponseEntity<Resource> getCandidatePhoto(@PathVariable Long id, Authentication authentication) {
        ImageDownload download = imageService.getApplicantCandidatePhoto(id, authentication.getName());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .body(download.resource());
    }

    @GetMapping("/applications/{id}/candidate-cover")
    public ResponseEntity<Resource> getCandidateCover(@PathVariable Long id, Authentication authentication) {
        ImageDownload download = imageService.getApplicantCandidateCover(id, authentication.getName());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .body(download.resource());
    }
}
