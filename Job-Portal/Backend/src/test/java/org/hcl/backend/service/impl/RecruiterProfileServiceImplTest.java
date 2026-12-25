package org.hcl.backend.service.impl;

import org.hcl.backend.dto.RecruiterProfileRequest;
import org.hcl.backend.dto.RecruiterProfileResponse;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.repository.UserRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecruiterProfileServiceImplTest {

    @Mock
    private UserRepository userRepository;

    @InjectMocks
    private RecruiterProfileServiceImpl recruiterProfileService;

    @Test
    void getMyProfile_whenRecruiterExists_returnsProfile() {
        User recruiter = new User();
        recruiter.setFullName("Bob Recruiter");
        recruiter.setEmail("bob@acme.com");
        recruiter.setRole(Role.RECRUITER);
        recruiter.setDesignation("Talent Lead");
        when(userRepository.findByEmail("bob@acme.com")).thenReturn(Optional.of(recruiter));

        RecruiterProfileResponse response = recruiterProfileService.getMyProfile("bob@acme.com");

        assertThat(response.fullName()).isEqualTo("Bob Recruiter");
        assertThat(response.email()).isEqualTo("bob@acme.com");
        assertThat(response.designation()).isEqualTo("Talent Lead");
    }

    @Test
    void updateMyProfile_updatesOnlyDesignation() {
        User recruiter = new User();
        recruiter.setFullName("Bob Recruiter");
        recruiter.setEmail("bob@acme.com");
        recruiter.setRole(Role.RECRUITER);
        recruiter.setDesignation("Recruiter");
        when(userRepository.findByEmail("bob@acme.com")).thenReturn(Optional.of(recruiter));
        when(userRepository.save(recruiter)).thenReturn(recruiter);

        RecruiterProfileResponse response = recruiterProfileService.updateMyProfile(
                "bob@acme.com", new RecruiterProfileRequest("  Senior Talent Lead  "));

        verify(userRepository).save(recruiter);
        assertThat(recruiter.getDesignation()).isEqualTo("Senior Talent Lead");
        assertThat(response.fullName()).isEqualTo("Bob Recruiter");
        assertThat(response.email()).isEqualTo("bob@acme.com");
        assertThat(response.designation()).isEqualTo("Senior Talent Lead");
    }

    @Test
    void getMyProfile_whenUserMissing_throwsNotFound() {
        when(userRepository.findByEmail("missing@acme.com")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> recruiterProfileService.getMyProfile("missing@acme.com"))
                .isInstanceOf(ResourceNotFoundException.class);
    }
}
