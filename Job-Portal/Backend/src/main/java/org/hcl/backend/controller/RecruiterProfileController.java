package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.RecruiterProfileRequest;
import org.hcl.backend.dto.RecruiterProfileResponse;
import org.hcl.backend.service.ImageService;
import org.hcl.backend.service.RecruiterProfileService;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/recruiters/me")
public class RecruiterProfileController {

    private final RecruiterProfileService recruiterProfileService;
    private final ImageService imageService;

    public RecruiterProfileController(RecruiterProfileService recruiterProfileService,
                                      ImageService imageService) {
        this.recruiterProfileService = recruiterProfileService;
        this.imageService = imageService;
    }

    @GetMapping("/profile")
    public ResponseEntity<RecruiterProfileResponse> getMyProfile(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(recruiterProfileService.getMyProfile(email));
    }

    @PutMapping("/profile")
    public ResponseEntity<RecruiterProfileResponse> updateMyProfile(@Valid @RequestBody RecruiterProfileRequest request,
                                                                    Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(recruiterProfileService.updateMyProfile(email, request));
    }

    @PutMapping(value = "/photo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MessageResponse> uploadPhoto(@RequestParam("file") MultipartFile file,
                                                       Authentication authentication) {
        return ResponseEntity.ok(imageService.uploadUserPhoto(authentication.getName(), file));
    }

    @GetMapping("/photo")
    public ResponseEntity<Resource> getPhoto(Authentication authentication) {
        ImageDownload download = imageService.getUserPhoto(authentication.getName());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .body(download.resource());
    }

    @DeleteMapping("/photo")
    public ResponseEntity<MessageResponse> deletePhoto(Authentication authentication) {
        return ResponseEntity.ok(imageService.deleteUserPhoto(authentication.getName()));
    }
}
