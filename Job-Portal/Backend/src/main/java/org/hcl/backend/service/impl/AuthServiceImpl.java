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
import org.hcl.backend.service.AuthService;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;


@Service
public class AuthServiceImpl implements AuthService {

    private final UserRepository userRepository;
    private final UserMapper userMapper;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtil jwtUtil;

    public AuthServiceImpl(UserRepository userRepository, UserMapper userMapper, PasswordEncoder passwordEncoder, JwtUtil jwtUtil) {
        this.userRepository = userRepository;
        this.userMapper = userMapper;
        this.passwordEncoder = passwordEncoder;
        this.jwtUtil = jwtUtil;
    }

    @Override
    @Transactional
    public UserResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (request.role() == Role.ADMIN) throw new ForbiddenException("Unauthorized role access");
        if (userRepository.existsByEmail(email)) throw new ConflictException("User already registered");
        String passwordHash = passwordEncoder.encode(request.password());
        User user = userMapper.toEntity(request,passwordHash);
        user.setEmail(email);
        User savedUser = userRepository.save(user);
        return userMapper.toResponse(savedUser);
    }

    @Override
    @Transactional(readOnly = true)
    public LoginResponse login(LoginRequest request) {
        String email = request.email().trim().toLowerCase();
        User user = userRepository.findByEmail(email).orElseThrow(()-> new  UnauthorizedException("Wrong Credentials"));
        if (!passwordEncoder.matches(request.password(), user.getPasswordHash())){
            throw new UnauthorizedException("Wrong Credentials");
        }
        if (!user.getActive()){
            throw new UnauthorizedException("Account is Deactivated");
        }
        String token = jwtUtil.generateToken(user);
        return new LoginResponse(token, userMapper.toResponse(user));
    }
}
