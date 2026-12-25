package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.dto.CompanySaveResult;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.service.CompanyService;
import org.hcl.backend.service.ImageService;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

@RestController
@RequestMapping("/api/v1/recruiters/me/company")
public class CompanyController {
    private final CompanyService companyService;
    private final ImageService imageService;

    public CompanyController(CompanyService companyService, ImageService imageService) {
        this.companyService = companyService;
        this.imageService = imageService;
    }

    @GetMapping
    public ResponseEntity<CompanyResponse> getMyCompany(Authentication authentication) {
        String email = authentication.getName();
        return ResponseEntity.ok(companyService.getMyCompany(email));
    }

    @PutMapping
    public ResponseEntity<CompanyResponse> saveMyCompany(@Valid @RequestBody CompanyRequest companyRequest,
                                                         Authentication authentication) {
        String email = authentication.getName();
        CompanySaveResult result = companyService.saveMyCompany(email, companyRequest);

        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.company());
    }

    @PutMapping(value = "/logo", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MessageResponse> uploadLogo(@RequestParam("file") MultipartFile file,
                                                      Authentication authentication) {
        return ResponseEntity.ok(imageService.uploadCompanyLogo(authentication.getName(), file));
    }

    @DeleteMapping("/logo")
    public ResponseEntity<MessageResponse> deleteLogo(Authentication authentication) {
        return ResponseEntity.ok(imageService.deleteCompanyLogo(authentication.getName()));
    }

    @PutMapping(value = "/cover", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MessageResponse> uploadCover(@RequestParam("file") MultipartFile file,
                                                       Authentication authentication) {
        return ResponseEntity.ok(imageService.uploadCompanyCover(authentication.getName(), file));
    }

    @DeleteMapping("/cover")
    public ResponseEntity<MessageResponse> deleteCover(Authentication authentication) {
        return ResponseEntity.ok(imageService.deleteCompanyCover(authentication.getName()));
    }
}
