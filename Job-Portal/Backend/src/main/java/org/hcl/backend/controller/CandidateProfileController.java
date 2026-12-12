package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.dto.CandidateProfileSaveResult;
import org.hcl.backend.service.CandidateProfileService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/candidates/me")
public class CandidateProfileController {
    private final CandidateProfileService candidateProfileService;

    public CandidateProfileController(CandidateProfileService candidateProfileService) {
        this.candidateProfileService = candidateProfileService;
    }

    @GetMapping
    public ResponseEntity<CandidateProfileResponse> getMyProfile(Authentication authentication){
        String email = authentication.getName();
        return ResponseEntity.ok(candidateProfileService.getMyProfile(email));
    }

    @PutMapping
    public ResponseEntity<CandidateProfileResponse> saveMyProfile(@Valid @RequestBody CandidateProfileRequest request, Authentication authentication){
        String email = authentication.getName();
        CandidateProfileSaveResult result = candidateProfileService.saveMyProfile(email,request);

        HttpStatus status = result.created() ? HttpStatus.CREATED: HttpStatus.OK;
        return ResponseEntity.status(status).body(result.candidateProfile());
    }
}
