package org.hcl.backend.service.impl;

import org.hcl.backend.dto.AdminUserResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.UserStatusRequest;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.UserMapper;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.AdminService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class AdminServiceImpl implements AdminService{
    private final UserRepository userRepository;
    private final UserMapper userMapper;

    public AdminServiceImpl(UserRepository userRepository, UserMapper userMapper) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
    }

    private void validateSort(Pageable pageable){
        for (Sort.Order order: pageable.getSort()){
            if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())){
                throw new BadRequestException("Invalid sort field: " + order.getProperty());
            }
        }
    }

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("fullName","email","role","active","createdAt");

    @Override
    @Transactional(readOnly = true)
    public PageResponse<AdminUserResponse> getUsers(Role role, Boolean active, Pageable pageable) {
        validateSort(pageable);
        Page<User> user = userRepository.searchUsers(role,active,pageable);
        Page<AdminUserResponse> responses = user.map(user1 -> userMapper.toAdminResponse(user1));
        return PageResponse.from(responses);
    }

    @Override
    @Transactional
    public AdminUserResponse updateUserStatus(Long id, String adminEmail, UserStatusRequest request) {
        User user = userRepository.findById(id).orElseThrow(()-> new ResourceNotFoundException("User not found"));
        if (request.active() == false && user.getEmail().equals(adminEmail)){
            throw new ConflictException("You cannot deactivate your own account");
        }
        user.setActive(request.active());
        User saved = userRepository.save(user);
        return userMapper.toAdminResponse(saved);
    }
}
