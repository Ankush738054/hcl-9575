package org.hcl.backend.controller;

import org.hcl.backend.dto.RecruiterStatsResponse;
import org.hcl.backend.service.RecruiterStatsService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/recruiter/stats")
public class RecruiterStatsController {
    private final RecruiterStatsService recruiterStatsService;

    public RecruiterStatsController(RecruiterStatsService recruiterStatsService) {
        this.recruiterStatsService = recruiterStatsService;
    }

    @GetMapping
    public ResponseEntity<RecruiterStatsResponse> getStats(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(recruiterStatsService.getRecruiterStats(email));
    }
}
