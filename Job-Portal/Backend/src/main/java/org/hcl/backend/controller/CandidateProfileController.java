package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.dto.CandidateProfileSaveResult;
import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.service.CandidateProfileService;
import org.hcl.backend.service.ImageService;
import org.springframework.core.io.Resource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/candidates/me")
public class CandidateProfileController {
    private final CandidateProfileService candidateProfileService;
    private final ImageService imageService;

    public CandidateProfileController(CandidateProfileService candidateProfileService,
                                      ImageService imageService) {
        this.candidateProfileService = candidateProfileService;
        this.imageService = imageService;
    }

    @GetMapping
    public ResponseEntity<CandidateProfileResponse> getMyProfile(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(candidateProfileService.getMyProfile(email));
    }

    @PutMapping
    public ResponseEntity<CandidateProfileResponse> saveMyProfile(@Valid @RequestBody CandidateProfileRequest request,
                                                                  Authentication authentication) {
        String email = authentication.getName();
        CandidateProfileSaveResult result = candidateProfileService.saveMyProfile(email, request);

        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.candidateProfile());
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

    @PutMapping(value = "/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MessageResponse> uploadCover(@RequestParam("file") MultipartFile file,
                                                       Authentication authentication) {
        return ResponseEntity.ok(imageService.uploadUserCover(authentication.getName(), file));
    }

    @GetMapping("/cover")
    public ResponseEntity<Resource> getCover(Authentication authentication) {
        ImageDownload download = imageService.getUserCover(authentication.getName());
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .body(download.resource());
    }

    @DeleteMapping("/cover")
    public ResponseEntity<MessageResponse> deleteCover(Authentication authentication) {
        return ResponseEntity.ok(imageService.deleteUserCover(authentication.getName()));
    }
}
