package org.hcl.backend.service.impl;

import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.dto.CandidateProfileSaveResult;
import org.hcl.backend.entity.CandidateProfile;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.CandidateProfileMapper;
import org.hcl.backend.repository.CandidateProfileRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.CandidateProfileService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;

@Service
public class CandidateProfileServiceImpl implements CandidateProfileService {

    private final CandidateProfileRepository candidateProfileRepository;
    private final UserRepository userRepository;
    private final CandidateProfileMapper candidateProfileMapper;

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    public CandidateProfileServiceImpl(CandidateProfileRepository candidateProfileRepository, UserRepository userRepository, CandidateProfileMapper candidateProfileMapper) {
        this.candidateProfileRepository = candidateProfileRepository;
        this.userRepository = userRepository;
        this.candidateProfileMapper = candidateProfileMapper;
    }

    @Override
    @Transactional(readOnly = true)
    public CandidateProfileResponse getMyProfile(String email) {
        User user = findUserByEmail(email);
        CandidateProfile candidateProfile = candidateProfileRepository.findByUser(user).orElseThrow(()-> new ResourceNotFoundException("Candidate Profile Not Found"));
        return candidateProfileMapper.toResponse(candidateProfile);
    }

    @Override
    @Transactional
    public CandidateProfileSaveResult saveMyProfile(String email, CandidateProfileRequest request) {
        User user = findUserByEmail(email);
        Optional<CandidateProfile> existing = candidateProfileRepository.findByUser(user);
        CandidateProfile candidateProfile;
        boolean created;
        if (existing.isPresent()){
            candidateProfile = existing.get();
            candidateProfileMapper.updateEntity(candidateProfile, request);
            created = false;
        }
        else {
            candidateProfile = candidateProfileMapper.toEntity(request);
            candidateProfile.setUser(user);
            created = true;
        }
        CandidateProfile saved = candidateProfileRepository.save(candidateProfile);
        return new CandidateProfileSaveResult(candidateProfileMapper.toResponse(saved),created);
    }
}
