package org.hcl.backend.controller;

import jakarta.validation.Valid;
import org.hcl.backend.dto.AdminStatsResponse;
import org.hcl.backend.dto.AdminUserResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.UserStatusRequest;
import org.hcl.backend.enums.Role;
import org.hcl.backend.service.AdminService;
import org.springdoc.core.annotations.ParameterObject;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.web.PageableDefault;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/admin")
public class AdminController {
    private final AdminService adminService;

    public AdminController(AdminService adminService) {
        this.adminService = adminService;
    }

    @GetMapping("/users")
    ResponseEntity<PageResponse<AdminUserResponse>> getUsers(@RequestParam(required = false) Role role, @RequestParam(required = false) Boolean active, @ParameterObject @PageableDefault(size = 10, sort = "createdAt", direction = Sort.Direction.DESC) Pageable pageable){
        return ResponseEntity.ok(adminService.getUsers(role,active,pageable));
    }

    @PatchMapping("/users/{id}/status")
    ResponseEntity<AdminUserResponse> updateUserStatus(@PathVariable Long id, @Valid @RequestBody UserStatusRequest request, Authentication authentication){
        String email = authentication.getName();
        return ResponseEntity.ok(adminService.updateUserStatus(id,email,request));
    }

    @GetMapping("/stats")
    ResponseEntity<AdminStatsResponse> getStats(){
        return ResponseEntity.ok(adminService.getStats());
    }
}
