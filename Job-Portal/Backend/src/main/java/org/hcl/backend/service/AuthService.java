package org.hcl.backend.service;

import org.hcl.backend.dto.LoginRequest;
import org.hcl.backend.dto.LoginResponse;
import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.UserResponse;

public interface AuthService {
    UserResponse register(RegisterRequest request);
    LoginResponse login(LoginRequest request);
}
