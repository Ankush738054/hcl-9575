package org.hcl.backend.controller;

import org.hcl.backend.dto.ImageDownload;
import org.hcl.backend.service.ImageService;
import org.springframework.core.io.Resource;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api/v1/companies")
public class PublicCompanyController {

    private final ImageService imageService;

    public PublicCompanyController(ImageService imageService) {
        this.imageService = imageService;
    }

    @GetMapping("/{id}/logo")
    public ResponseEntity<Resource> getCompanyLogo(@PathVariable Long id) {
        ImageDownload download = imageService.getCompanyLogo(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .body(download.resource());
    }

    @GetMapping("/{id}/cover")
    public ResponseEntity<Resource> getCompanyCover(@PathVariable Long id) {
        ImageDownload download = imageService.getCompanyCover(id);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType(download.contentType()))
                .body(download.resource());
    }
}
