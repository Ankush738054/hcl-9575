// Unit tests for SavedJobServiceImpl using Mockito.
package org.hcl.backend.service.impl;

import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.SavedJobResponse;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.SavedJob;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.SavedJobMapper;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.SavedJobRepository;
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

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SavedJobServiceImplTest {

    @Mock
    private SavedJobRepository savedJobRepository;

    @Mock
    private JobRepository jobRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private SavedJobMapper savedJobMapper;

    @InjectMocks
    private SavedJobServiceImpl savedJobService;

    private User buildUser(Long id, String email) {
        User user = new User();
        ReflectionTestUtils.setField(user, "id", id);
        user.setEmail(email);
        return user;
    }

    private Job buildJob(Long id, JobStatus status) {
        Job job = new Job();
        ReflectionTestUtils.setField(job, "id", id);
        job.setTitle("Backend Developer");
        job.setStatus(status);
        return job;
    }

    private JobResponse buildJobResponse(Long id, JobStatus status) {
        return new JobResponse(
                id, "Backend Developer", "Desc", "Remote", JobType.FULL_TIME,
                BigDecimal.TEN, BigDecimal.valueOf(100), 2, "Java",
                LocalDate.now().plusDays(10), status, "Acme Corp", 1L, null, LocalDateTime.now());
    }

    @Test
    void saveJob_whenOpenAndNotSaved_savesAndReturnsResponse() {
        User candidate = buildUser(1L, "alice@example.com");
        Job job = buildJob(10L, JobStatus.OPEN);
        SavedJobResponse expected = new SavedJobResponse(buildJobResponse(10L, JobStatus.OPEN), LocalDateTime.now());

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(savedJobRepository.existsByCandidateIdAndJobId(1L, 10L)).thenReturn(false);
        when(savedJobRepository.save(any(SavedJob.class))).thenAnswer(inv -> inv.getArgument(0));
        when(savedJobMapper.toResponse(any(SavedJob.class))).thenReturn(expected);

        SavedJobResponse actual = savedJobService.saveJob("alice@example.com", 10L);

        assertThat(actual).isEqualTo(expected);
        verify(savedJobRepository).save(any(SavedJob.class));
    }

    @Test
    void saveJob_whenJobNotFound_throwsNotFound() {
        User candidate = buildUser(1L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(99L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> savedJobService.saveJob("alice@example.com", 99L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Job not found");
        verify(savedJobRepository, never()).save(any());
    }

    @Test
    void saveJob_whenJobClosed_throwsBadRequest() {
        User candidate = buildUser(1L, "alice@example.com");
        Job job = buildJob(10L, JobStatus.CLOSED);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));

        assertThatThrownBy(() -> savedJobService.saveJob("alice@example.com", 10L))
                .isInstanceOf(BadRequestException.class)
                .hasMessage("Job is not open");
        verify(savedJobRepository, never()).save(any());
    }

    @Test
    void saveJob_whenAlreadySaved_throwsConflict() {
        User candidate = buildUser(1L, "alice@example.com");
        Job job = buildJob(10L, JobStatus.OPEN);
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(jobRepository.findById(10L)).thenReturn(Optional.of(job));
        when(savedJobRepository.existsByCandidateIdAndJobId(1L, 10L)).thenReturn(true);

        assertThatThrownBy(() -> savedJobService.saveJob("alice@example.com", 10L))
                .isInstanceOf(ConflictException.class)
                .hasMessage("Job is already saved");
        verify(savedJobRepository, never()).save(any());
    }

    @Test
    void unsaveJob_whenSaved_deletesAndReturnsMessage() {
        User candidate = buildUser(1L, "alice@example.com");
        SavedJob savedJob = new SavedJob();
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(savedJobRepository.findByCandidateIdAndJobId(1L, 10L)).thenReturn(Optional.of(savedJob));

        MessageResponse response = savedJobService.unsaveJob("alice@example.com", 10L);

        assertThat(response.message()).isEqualTo("Job removed from saved jobs.");
        verify(savedJobRepository).delete(savedJob);
    }

    @Test
    void unsaveJob_whenNotSaved_throwsNotFound() {
        User candidate = buildUser(1L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(savedJobRepository.findByCandidateIdAndJobId(1L, 10L)).thenReturn(Optional.empty());

        assertThatThrownBy(() -> savedJobService.unsaveJob("alice@example.com", 10L))
                .isInstanceOf(ResourceNotFoundException.class)
                .hasMessage("Saved job not found");
        verify(savedJobRepository, never()).delete(any());
    }

    @Test
    void getMySavedJobs_returnsPagedSavedJobsIncludingClosed() {
        User candidate = buildUser(1L, "alice@example.com");
        SavedJob savedJob = new SavedJob();
        savedJob.setJob(buildJob(10L, JobStatus.CLOSED));
        SavedJobResponse mapped = new SavedJobResponse(buildJobResponse(10L, JobStatus.CLOSED), LocalDateTime.now());
        Pageable pageable = PageRequest.of(0, 10, Sort.by(Sort.Direction.DESC, "createdAt"));
        Page<SavedJob> page = new PageImpl<>(List.of(savedJob), pageable, 1);

        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(savedJobRepository.findByCandidateId(1L, pageable)).thenReturn(page);
        when(savedJobMapper.toResponse(savedJob)).thenReturn(mapped);

        PageResponse<SavedJobResponse> result = savedJobService.getMySavedJobs("alice@example.com", pageable);

        assertThat(result.content()).containsExactly(mapped);
        assertThat(result.content().get(0).job().status()).isEqualTo(JobStatus.CLOSED);
    }

    @Test
    void getMySavedJobs_whenInvalidSort_throwsBadRequest() {
        Pageable pageable = PageRequest.of(0, 10, Sort.by("title"));

        assertThatThrownBy(() -> savedJobService.getMySavedJobs("alice@example.com", pageable))
                .isInstanceOf(BadRequestException.class)
                .hasMessageContaining("Invalid sort field: title");
        verify(savedJobRepository, never()).findByCandidateId(any(), any());
    }

    @Test
    void getSavedJobIds_returnsListOfIds() {
        User candidate = buildUser(1L, "alice@example.com");
        when(userRepository.findByEmail("alice@example.com")).thenReturn(Optional.of(candidate));
        when(savedJobRepository.findJobIdsByCandidateId(1L)).thenReturn(List.of(10L, 20L));

        List<Long> ids = savedJobService.getSavedJobIds("alice@example.com");

        assertThat(ids).containsExactly(10L, 20L);
    }
}
