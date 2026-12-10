package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.CompanyRequest;
import org.hcl.backend.dto.CompanyResponse;
import org.hcl.backend.dto.CompanySaveResult;
import org.hcl.backend.service.CompanyService;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/recruiters/me/company")
public class CompanyController {
    private final CompanyService companyService;

    public CompanyController(CompanyService companyService) {
        this.companyService = companyService;
    }

    @GetMapping
    public ResponseEntity<CompanyResponse> getMyCompany(Authentication authentication){
        String email =  authentication.getName();
        return ResponseEntity.ok(companyService.getMyCompany(email));
    }

    @PutMapping
    public ResponseEntity<CompanyResponse> saveMyCompany(@Valid @RequestBody CompanyRequest companyRequest, Authentication authentication){
        String email = authentication.getName();
        CompanySaveResult result = companyService.saveMyCompany(email,companyRequest);

        HttpStatus status = result.created() ? HttpStatus.CREATED : HttpStatus.OK;
        return ResponseEntity.status(status).body(result.company());
    }
}
