package org.hcl.backend.mapper;

import org.hcl.backend.dto.AdminUserResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.UserResponse;
import org.hcl.backend.entity.User;
import org.springframework.stereotype.Component;

@Component
public class UserMapper {
    public UserResponse toResponse(User user){
        return new UserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getActive()
        );
    }

    public User toEntity(RegisterRequest request, String passwordHash){
        User user = new User();
        user.setFullName(request.fullName());
        user.setEmail(request.email());
        user.setRole(request.role());
        user.setPasswordHash(passwordHash);
        user.setActive(true);
        user.setEmailVerified(false);
        return user;
    }

    public AdminUserResponse toAdminResponse(User user){
        return new AdminUserResponse(
                user.getId(),
                user.getFullName(),
                user.getEmail(),
                user.getRole(),
                user.getActive(),
                user.getCreatedAt()
        );
    }
}
