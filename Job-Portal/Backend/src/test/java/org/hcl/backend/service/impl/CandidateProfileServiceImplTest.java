package org.hcl.backend.service.impl;

import org.hcl.backend.dto.CandidateProfileRequest;
import org.hcl.backend.dto.CandidateProfileResponse;
import org.hcl.backend.dto.CandidateProfileSaveResult;
import org.hcl.backend.entity.CandidateProfile;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.mapper.CandidateProfileMapper;
import org.hcl.backend.repository.CandidateProfileRepository;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class CandidateProfileServiceImplTest {

    @Mock
    private CandidateProfileRepository candidateProfileRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private CandidateProfileMapper candidateProfileMapper;

    @InjectMocks
    private CandidateProfileServiceImpl candidateProfileService;

    @Test
    void saveMyProfile_whenProfileDoesNotExist_returnsCreatedTrue() {
        User candidate = new User();
        ReflectionTestUtils.setField(candidate, "id", 1L);
        candidate.setEmail("candidate@example.com");
        candidate.setRole(Role.CANDIDATE);
        CandidateProfileRequest request = new CandidateProfileRequest(
                "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech",
                "About me", "Bangalore", "https://linkedin.com/in/alice", "https://github.com/alice", "   ");
        CandidateProfile profile = new CandidateProfile();
        CandidateProfileResponse response = new CandidateProfileResponse(
                10L, "9876543210", "Java Dev", "Java, Spring", 3, "B.Tech",
                "About me", "Bangalore", "https://linkedin.com/in/alice", "https://github.com/alice", null, false, false);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUser(candidate)).thenReturn(Optional.empty());
        when(candidateProfileMapper.toEntity(request)).thenReturn(profile);
        when(candidateProfileRepository.save(profile)).thenReturn(profile);
        when(candidateProfileMapper.toResponse(profile)).thenReturn(response);

        CandidateProfileSaveResult actual = candidateProfileService.saveMyProfile("candidate@example.com", request);

        assertThat(actual.created()).isTrue();
        assertThat(actual.candidateProfile()).isEqualTo(response);
        assertThat(request.portfolioUrl()).isNull();
        assertThat(profile.getUser()).isEqualTo(candidate);
    }

    @Test
    void saveMyProfile_whenProfileExists_returnsCreatedFalse() {
        User candidate = new User();
        ReflectionTestUtils.setField(candidate, "id", 1L);
        candidate.setEmail("candidate@example.com");
        candidate.setRole(Role.CANDIDATE);
        CandidateProfileRequest request = new CandidateProfileRequest(
                "9876543210", "Senior Java Dev", "Java, Spring", 5, "B.Tech",
                "Updated bio", "Mumbai", "", "https://github.com/alice", "https://alice.dev");
        CandidateProfile existing = new CandidateProfile();
        ReflectionTestUtils.setField(existing, "id", 10L);
        existing.setUser(candidate);
        CandidateProfileResponse response = new CandidateProfileResponse(
                10L, "9876543210", "Senior Java Dev", "Java, Spring", 5, "B.Tech",
                "Updated bio", "Mumbai", null, "https://github.com/alice", "https://alice.dev", false, false);
        when(userRepository.findByEmail("candidate@example.com")).thenReturn(Optional.of(candidate));
        when(candidateProfileRepository.findByUser(candidate)).thenReturn(Optional.of(existing));
        when(candidateProfileRepository.save(existing)).thenReturn(existing);
        when(candidateProfileMapper.toResponse(existing)).thenReturn(response);

        CandidateProfileSaveResult actual = candidateProfileService.saveMyProfile("candidate@example.com", request);

        verify(candidateProfileMapper).updateEntity(existing, request);
        assertThat(actual.created()).isFalse();
        assertThat(actual.candidateProfile()).isEqualTo(response);
        assertThat(request.linkedinUrl()).isNull();
    }
}
