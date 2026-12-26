// Implementation of SavedJobService for saving, unsaving, and listing candidate jobs.
package org.hcl.backend.service.impl;

import org.hcl.backend.dto.MessageResponse;
import org.hcl.backend.dto.PageResponse;
import org.hcl.backend.dto.SavedJobResponse;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.SavedJob;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.SavedJobMapper;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.SavedJobRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.SavedJobService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Set;

@Service
public class SavedJobServiceImpl implements SavedJobService {

    private static final Set<String> ALLOWED_SORT_FIELDS = Set.of("createdAt");

    private final SavedJobRepository savedJobRepository;
    private final JobRepository jobRepository;
    private final UserRepository userRepository;
    private final SavedJobMapper savedJobMapper;

    public SavedJobServiceImpl(SavedJobRepository savedJobRepository,
                               JobRepository jobRepository,
                               UserRepository userRepository,
                               SavedJobMapper savedJobMapper) {
        this.savedJobRepository = savedJobRepository;
        this.jobRepository = jobRepository;
        this.userRepository = userRepository;
        this.savedJobMapper = savedJobMapper;
    }

    @Override
    @Transactional
    public SavedJobResponse saveJob(String email, Long jobId) {
        User candidate = findUserByEmail(email);
        Job job = jobRepository.findById(jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Job not found"));
        if (job.getStatus() != JobStatus.OPEN) {
            throw new BadRequestException("Job is not open");
        }
        if (savedJobRepository.existsByCandidateIdAndJobId(candidate.getId(), jobId)) {
            throw new ConflictException("Job is already saved");
        }
        SavedJob savedJob = new SavedJob();
        savedJob.setCandidate(candidate);
        savedJob.setJob(job);
        return savedJobMapper.toResponse(savedJobRepository.save(savedJob));
    }

    @Override
    @Transactional
    public MessageResponse unsaveJob(String email, Long jobId) {
        User candidate = findUserByEmail(email);
        SavedJob savedJob = savedJobRepository.findByCandidateIdAndJobId(candidate.getId(), jobId)
                .orElseThrow(() -> new ResourceNotFoundException("Saved job not found"));
        savedJobRepository.delete(savedJob);
        return new MessageResponse("Job removed from saved jobs.");
    }

    @Override
    @Transactional(readOnly = true)
    public PageResponse<SavedJobResponse> getMySavedJobs(String email, Pageable pageable) {
        validateSort(pageable);
        User candidate = findUserByEmail(email);
        Page<SavedJob> savedJobs = savedJobRepository.findByCandidateId(candidate.getId(), pageable);
        return PageResponse.from(savedJobs.map(savedJobMapper::toResponse));
    }

    @Override
    @Transactional(readOnly = true)
    public List<Long> getSavedJobIds(String email) {
        User candidate = findUserByEmail(email);
        return savedJobRepository.findJobIdsByCandidateId(candidate.getId());
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }

    private void validateSort(Pageable pageable) {
        for (Sort.Order order : pageable.getSort()) {
            if (!ALLOWED_SORT_FIELDS.contains(order.getProperty())) {
                throw new BadRequestException("Invalid sort field: " + order.getProperty());
            }
        }
    }
}
