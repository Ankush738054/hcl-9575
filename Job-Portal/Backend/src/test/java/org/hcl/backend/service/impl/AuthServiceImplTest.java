package org.hcl.backend.service.impl;

import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.LoginResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.UserResponse;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.UnauthorizedException;
import org.hcl.backend.mapper.UserMapper;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.security.JwtUtil;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @Mock
    private UserMapper userMapper;

    @Mock
    private PasswordEncoder passwordEncoder;

    @Mock
    private JwtUtil jwtUtil;

    @InjectMocks
    private AuthServiceImpl authService;

    @Test
    void register_whenValidCandidate_returnsUserResponse() {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", " Alice@Example.com ", "password123");
        User user = new User();
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setRole(Role.CANDIDATE);
        user.setPasswordHash("hashed");
        user.setActive(true);
        UserResponse expected = new UserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true);
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(false);
        when(passwordEncoder.encode("password123")).thenReturn("hashed");
        when(userMapper.toEntity(request, "hashed")).thenReturn(user);
        when(userRepository.save(user)).thenReturn(user);
        when(userMapper.toResponse(user)).thenReturn(expected);

        UserResponse actual = authService.register(request);

        assertThat(actual).isEqualTo(expected);
        assertThat(user.getEmail()).isEqualTo("alice@example.com");
    }

    @Test
    void register_whenRoleIsAdmin_throwsForbidden() {
        RegisterRequest request = new RegisterRequest(Role.ADMIN, "Admin", "admin@example.com", "password123");

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ForbiddenException.class);
    }

    @Test
    void register_whenEmailExists_throwsConflict() {
        RegisterRequest request = new RegisterRequest(Role.CANDIDATE, "Alice", "alice@example.com", "password123");
        when(userRepository.existsByEmail("alice@example.com")).thenReturn(true);

        assertThatThrownBy(() -> authService.register(request))
                .isInstanceOf(ConflictException.class);
    }

    @Test
    void login_whenValidCredentials_returnsLoginResponse() {
        LoginRequest request = new LoginRequest("alice@example.com", "password123");
        User user = new User();
        user.setFullName("Alice");
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setRole(Role.CANDIDATE);
        user.setActive(true);
        UserResponse userResponse = new UserResponse(1L, "Alice", "alice@example.com", Role.CANDIDATE, true);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "hashed")).thenReturn(true);
        when(jwtUtil.generateToken(user)).thenReturn("jwt-token");
        when(userMapper.toResponse(user)).thenReturn(userResponse);

        LoginResponse response = authService.login(request);

        assertThat(response.token()).isEqualTo("jwt-token");
        assertThat(response.user()).isEqualTo(userResponse);
    }

    @Test
    void login_whenUserNotFound_throwsUnauthorized() {
        LoginRequest request = new LoginRequest("missing@example.com", "password123");
        when(userRepository.findByEmail("missing@example.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void login_whenWrongPassword_throwsUnauthorized() {
        LoginRequest request = new LoginRequest("alice@example.com", "wrongpass");
        User user = new User();
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setActive(true);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("wrongpass", "hashed")).thenReturn(false);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }

    @Test
    void login_whenAccountDeactivated_throwsUnauthorized() {
        LoginRequest request = new LoginRequest("alice@example.com", "password123");
        User user = new User();
        user.setEmail("alice@example.com");
        user.setPasswordHash("hashed");
        user.setActive(false);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(user));
        when(passwordEncoder.matches("password123", "hashed")).thenReturn(true);

        assertThatThrownBy(() -> authService.login(request))
                .isInstanceOf(UnauthorizedException.class);
    }
}
