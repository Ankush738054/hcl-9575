package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.ResumeAnalysisRequest;
import org.hcl.backend.dto.ResumeAnalysisResponse;
import org.hcl.backend.dto.ResumeDownload;
import org.hcl.backend.dto.ResumeResponse;
import org.hcl.backend.service.ResumeAnalysisService;
import org.hcl.backend.service.ResumeService;
import org.springframework.core.io.Resource;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.nio.charset.StandardCharsets;
import java.util.List;

@RestController
@RequestMapping("/api/v1/candidates/me/resumes")
public class ResumeController {

    private final ResumeService resumeService;
    private final ResumeAnalysisService resumeAnalysisService;

    public ResumeController(ResumeService resumeService, ResumeAnalysisService resumeAnalysisService) {
        this.resumeService = resumeService;
        this.resumeAnalysisService = resumeAnalysisService;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResumeResponse> uploadResume(@RequestParam("file") MultipartFile file,
                                                       Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(resumeService.uploadResume(email, file));
    }

    @GetMapping
    public ResponseEntity<List<ResumeResponse>> getMyResumes(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(resumeService.getMyResumes(email));
    }

    @GetMapping("/{id}/download")
    public ResponseEntity<Resource> downloadResume(@PathVariable Long id, Authentication authentication) {
        String email = authentication.getName();
        ResumeDownload download = resumeService.downloadResume(email, id);
        String safeName = download.originalFileName().replaceAll("[\\r\\n\"]", "_");
        ContentDisposition contentDisposition = ContentDisposition.attachment()
                .filename(safeName, StandardCharsets.UTF_8)
                .build();

        return ResponseEntity.ok()
                .contentType(MediaType.APPLICATION_PDF)
                .header(HttpHeaders.CONTENT_DISPOSITION, contentDisposition.toString())
                .body(download.resource());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<MessageResponse> deleteResume(@PathVariable Long id, Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(resumeService.deleteResume(email, id));
    }

    @PostMapping("/{id}/analysis")
    public ResponseEntity<ResumeAnalysisResponse> analyzeResume(@PathVariable Long id,
                                                                @Valid @RequestBody ResumeAnalysisRequest request,
                                                                Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(resumeAnalysisService.analyzeResume(email, id, request));
    }

    @GetMapping("/{id}/analysis")
    public ResponseEntity<ResumeAnalysisResponse> getLatestAnalysis(@PathVariable Long id,
                                                                    @RequestParam(required = false) Long jobId,
                                                                    Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(resumeAnalysisService.getLatestAnalysis(email, id, jobId));
    }
}
