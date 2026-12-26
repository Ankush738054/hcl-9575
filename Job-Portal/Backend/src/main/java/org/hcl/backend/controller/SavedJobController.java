// REST controller exposing candidate saved-job endpoints.
package org.hcl.backend.controller;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.SavedJobResponse;
import org.hcl.backend.service.SavedJobService;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/v1/saved-jobs")
public class SavedJobController {

    private final SavedJobService savedJobService;

    public SavedJobController(SavedJobService savedJobService) {
        this.savedJobService = savedJobService;
    }

    @PostMapping("/{jobId}")
    public ResponseEntity<SavedJobResponse> saveJob(@PathVariable Long jobId, Authentication authentication) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(savedJobService.saveJob(authentication.getName(), jobId));
    }

    @DeleteMapping("/{jobId}")
    public ResponseEntity<MessageResponse> unsaveJob(@PathVariable Long jobId, Authentication authentication) {
        return ResponseEntity.ok(savedJobService.unsaveJob(authentication.getName(), jobId));
    }

    @GetMapping
    public ResponseEntity<PageResponse<SavedJobResponse>> getMySavedJobs(
            Authentication authentication,
            @ParameterObject @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable) {
        return ResponseEntity.ok(savedJobService.getMySavedJobs(authentication.getName(), pageable));
    }

    @GetMapping("/ids")
    public ResponseEntity<List<Long>> getSavedJobIds(Authentication authentication) {
        return ResponseEntity.ok(savedJobService.getSavedJobIds(authentication.getName()));
    }
}
