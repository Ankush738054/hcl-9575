package org.hcl.backend.service;

import org.hcl.backend.dto.RegisterRequest;
import org.hcl.backend.dto.UserResponse;

public interface AuthService {
    UserResponse register(RegisterRequest request);
}
