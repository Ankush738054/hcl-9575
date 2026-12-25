package org.hcl.backend.service.impl;

import org.hcl.backend.dto.RecruiterProfileRequest;
import org.hcl.backend.dto.RecruiterProfileResponse;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.RecruiterProfileService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class RecruiterProfileServiceImpl implements RecruiterProfileService {

    private final UserRepository userRepository;

    public RecruiterProfileServiceImpl(UserRepository userRepository) {
        this.userRepository = userRepository;
    }

    @Override
    @Transactional(readOnly = true)
    public RecruiterProfileResponse getMyProfile(String email) {
        User user = findUserByEmail(email);
        return toResponse(user);
    }

    @Override
    @Transactional
    public RecruiterProfileResponse updateMyProfile(String email, RecruiterProfileRequest request) {
        User user = findUserByEmail(email);
        user.setDesignation(request.designation());
        User saved = userRepository.save(user);
        return toResponse(saved);
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    private RecruiterProfileResponse toResponse(User user) {
        boolean hasPhoto = user.getPhotoFileName() != null && !user.getPhotoFileName().isBlank();
        boolean hasCover = user.getCoverFileName() != null && !user.getCoverFileName().isBlank();
        return new RecruiterProfileResponse(
                user.getFullName(),
                user.getEmail(),
                user.getDesignation(),
                hasPhoto,
                hasCover
        );
    }
}
