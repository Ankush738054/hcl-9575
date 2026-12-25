package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.RecruiterProfileRequest;
import org.hcl.backend.dto.RecruiterProfileResponse;
import org.hcl.backend.service.RecruiterProfileService;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/recruiters/me/profile")
public class RecruiterProfileController {

    private final RecruiterProfileService recruiterProfileService;

    public RecruiterProfileController(RecruiterProfileService recruiterProfileService) {
        this.recruiterProfileService = recruiterProfileService;
    }

    @GetMapping
    public ResponseEntity<RecruiterProfileResponse> getMyProfile(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(recruiterProfileService.getMyProfile(email));
    }

    @PutMapping
    public ResponseEntity<RecruiterProfileResponse> updateMyProfile(@Valid @RequestBody RecruiterProfileRequest request,
                                                                    Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(recruiterProfileService.updateMyProfile(email, request));
    }
}
