package org.hcl.backend.service;

import org.hcl.backend.dto.AdminStatsResponse;
import org.hcl.backend.dto.AdminUserResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.UserStatusRequest;
import org.hcl.backend.enums.Role;
import org.springframework.data.domain.Pageable;

public interface AdminService {
    PageResponse<AdminUserResponse> getUsers(Role role, Boolean active, Pageable pageable);
    AdminUserResponse updateUserStatus(Long id, String adminEmail, UserStatusRequest request);
    AdminStatsResponse getStats();
}
