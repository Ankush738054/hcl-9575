package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.JobRankingResponse;
import org.hcl.backend.dto.RankingConfirmRequest;
import org.hcl.backend.dto.RankingConfirmResponse;
import org.hcl.backend.service.JobRankingService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/jobs/{jobId}/ranking")
public class JobRankingController {

    private final JobRankingService jobRankingService;

    public JobRankingController(JobRankingService jobRankingService) {
        this.jobRankingService = jobRankingService;
    }

    @PostMapping
    public ResponseEntity<JobRankingResponse> startRanking(@PathVariable Long jobId,
                                                           Authentication authentication) {
        return ResponseEntity.status(HttpStatus.ACCEPTED)
                .body(jobRankingService.startRanking(authentication.getName(), jobId));
    }

    @GetMapping
    public ResponseEntity<JobRankingResponse> getRanking(@PathVariable Long jobId,
                                                         Authentication authentication) {
        return ResponseEntity.ok(jobRankingService.getRanking(authentication.getName(), jobId));
    }

    @PostMapping("/confirm")
    public ResponseEntity<RankingConfirmResponse> confirmRanking(@PathVariable Long jobId,
                                                                 @Valid @RequestBody RankingConfirmRequest request,
                                                                 Authentication authentication) {
        return ResponseEntity.ok(jobRankingService.confirmRanking(authentication.getName(), jobId, request));
    }
}
