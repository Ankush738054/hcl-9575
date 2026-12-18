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
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AdminServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    @Mock
    private JobRepository jobRepository;

    @Mock
    private ApplicationRepository applicationRepository;

    @InjectMocks
    private AdminServiceImpl adminService;

    @Test
    void getUsers_whenValidFilter_returnsUserPage() {
        Pageable pageable = PageRequest.of(0, 10, Sort.by("createdAt"));
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 1L);
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setRole(Role.CANDIDATE);
        user.setActive(true);
        Page<User> page = new PageImpl<>(List.of(user), pageable, 1);
        AdminUserResponse response = new AdminUserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true, LocalDateTime.now());
        when(userRepository.searchUsers(Role.CANDIDATE, true, pageable)).thenReturn(page);
        when(userMapper.toAdminResponse(user)).thenReturn(response);

        PageResponse<AdminUserResponse> actual = adminService.getUsers(Role.CANDIDATE, true, pageable);

        assertThat(actual.content()).containsExactly(response);
        assertThat(actual.totalElements()).isEqualTo(1L);
    }

    @Test
    void getUsers_whenInvalidSortField_throwsBadRequest() {
        Pageable pageable = PageRequest.of(0, 10, Sort.by("passwordHash"));

        assertThatThrownBy(() -> adminService.getUsers(null, null, pageable))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void updateUserStatus_whenValid_updatesAndReturnsUser() {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 2L);
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setRole(Role.CANDIDATE);
        user.setActive(true);
        UserStatusRequest request = new UserStatusRequest(false);
        AdminUserResponse expected = new AdminUserResponse(2L, "Alice", "alice@example.com", Role.CANDIDATE, false, LocalDateTime.now());
        when(userRepository.findById(2L)).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);
        when(userMapper.toAdminResponse(user)).thenReturn(expected);

        AdminUserResponse actual = adminService.updateUserStatus(2L, "admin@example.com", request);

        assertThat(actual).isEqualTo(expected);
        assertThat(user.getActive()).isFalse();
    }

    @Test
    void updateUserStatus_whenDeactivatingOwnAccount_throwsConflict() {
        User admin = new User();
        ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setEmail("admin@example.com");
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        UserStatusRequest request = new UserStatusRequest(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> adminService.updateUserStatus(1L, "admin@example.com", request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void updateUserStatus_whenDeactivatingOwnAccountWithDifferentCase_throwsConflict() {
        User admin = new User();
        ReflectionTestUtils.setField(admin, "id", 1L);
        admin.setEmail("admin@example.com");
        admin.setRole(Role.ADMIN);
        admin.setActive(true);
        UserStatusRequest request = new UserStatusRequest(false);
        when(userRepository.findById(1L)).thenReturn(Optional.of(admin));

        assertThatThrownBy(() -> adminService.updateUserStatus(1L, "ADMIN@example.com", request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void updateUserStatus_whenActiveIsNull_setsNullAndReturnsResponse() {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", 2L);
        user.setEmail("alice@example.com");
        user.setRole(Role.CANDIDATE);
        user.setActive(true);
        UserStatusRequest request = new UserStatusRequest(null);
        AdminUserResponse expected = new AdminUserResponse(2L, "Alice", "alice@example.com", Role.CANDIDATE, false, LocalDateTime.now());
        when(userRepository.findById(2L)).thenReturn(Optional.of(user));
        when(userRepository.save(user)).thenReturn(user);
        when(userMapper.toAdminResponse(user)).thenReturn(expected);

        AdminUserResponse actual = adminService.updateUserStatus(2L, "admin@example.com", request);

        assertThat(user.getActive()).isNull();
        assertThat(actual).isEqualTo(expected);
    }

    @Test
    void updateUserStatus_whenUnknownUserId_throwsResourceNotFound() {
        UserStatusRequest request = new UserStatusRequest(false);
        when(userRepository.findById(999L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> adminService.updateUserStatus(999L, "admin@example.com", request))
                .isInstanceOf(ResourceNotFoundException.class);
    }

    @Test
    void getStats_returnsAggregatedCounts() {
        when(userRepository.count()).thenReturn(10L);
        when(userRepository.countByRole(Role.CANDIDATE)).thenReturn(6L);
        when(userRepository.countByRole(Role.RECRUITER)).thenReturn(3L);
        when(userRepository.countByRole(Role.ADMIN)).thenReturn(1L);
        when(jobRepository.count()).thenReturn(8L);
        when(jobRepository.countByStatus(JobStatus.OPEN)).thenReturn(5L);
        when(jobRepository.countByStatus(JobStatus.CLOSED)).thenReturn(3L);
        when(applicationRepository.count()).thenReturn(20L);

        AdminStatsResponse actual = adminService.getStats();

        assertThat(actual).isEqualTo(new AdminStatsResponse(10L, 6L, 3L, 1L, 8L, 5L, 3L, 20L));
    }
}
