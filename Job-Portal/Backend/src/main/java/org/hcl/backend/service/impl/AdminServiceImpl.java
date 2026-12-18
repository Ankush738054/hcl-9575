package org.hcl.backend.service.impl;

import org.hcl.backend.dto.AdminStatsResponse;
import org.hcl.backend.dto.AdminUserResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.UserStatusRequest;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.UserMapper;
import org.hcl.backend.repository.ApplicationRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.AdminService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Set;

@Service
public class AdminServiceImpl implements AdminService{
    private static final Logger log = LoggerFactory.getLogger(AdminServiceImpl.class);
    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final JobRepository jobRepository;
    private final ApplicationRepository applicationRepository;

    public AdminServiceImpl(UserRepository userRepository, UserMapper userMapper, JobRepository jobRepository, ApplicationRepository applicationRepository) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.jobRepository = jobRepository;
        this.applicationRepository = applicationRepository;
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
        if (Boolean.FALSE.equals(request.active()) && user.getEmail().equalsIgnoreCase(adminEmail)){
            throw new ConflictException("You cannot deactivate your own account");
        }
        user.setActive(request.active());
        User saved = userRepository.save(user);
        return userMapper.toAdminResponse(saved);
    }

    @Override
    @Transactional(readOnly = true)
    public AdminStatsResponse getStats() {
        long totalUsers = userRepository.count();
        long totalCandidatesUser = userRepository.countByRole(Role.CANDIDATE);
        long totalRecruitersUser = userRepository.countByRole(Role.RECRUITER);
        long totalAdminsUser = userRepository.countByRole(Role.ADMIN);
        long totalJobs = jobRepository.count();
        long totalOpenJobs = jobRepository.countByStatus(JobStatus.OPEN);
        long totalClosedJobs = jobRepository.countByStatus(JobStatus.CLOSED);
        long totalApplications = applicationRepository.count();
        return new AdminStatsResponse(
                totalUsers,
                totalCandidatesUser,
                totalRecruitersUser,
                totalAdminsUser,
                totalJobs,
                totalOpenJobs,
                totalClosedJobs,
                totalApplications
        );
    }
}
