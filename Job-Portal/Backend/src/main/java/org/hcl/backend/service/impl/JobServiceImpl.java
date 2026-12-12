package org.hcl.backend.service.impl;

import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.JobMapper;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.JobService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;

@Service
public class JobServiceImpl implements JobService {
    private final JobRepository jobRepository;
    private final CompanyRepository companyRepository;
    private final JobMapper jobMapper;
    private final UserRepository userRepository;

    public JobServiceImpl(JobRepository jobRepository, CompanyRepository companyRepository, JobMapper jobMapper, UserRepository userRepository) {
        this.jobRepository = jobRepository;
        this.companyRepository = companyRepository;
        this.jobMapper = jobMapper;
        this.userRepository = userRepository;
    }

    private User findUserByEmail(String email) {
        return userRepository.findByEmail(email)
                .orElseThrow(() -> new ResourceNotFoundException("User does not exist"));
    }
    private void validateSalaryRange(JobRequest request) {
        if (request.salaryMin() != null && request.salaryMax() != null && request.salaryMin().compareTo(request.salaryMax())>0){
            throw new BadRequestException("Salary minimum cannot be greater than salary maximum");
        }
    }
    private void validateDeadline(JobRequest request){
        if (request.deadline() != null && request.deadline().isBefore(LocalDate.now())){
            throw new BadRequestException("Deadline cannot be in the past");
        }
    }

    @Override
    @Transactional
    public JobResponse createJob(String email, JobRequest request) {
        User user = findUserByEmail(email);
        Company company = companyRepository.findByRecruiter(user)
                .orElseThrow(() -> new ResourceNotFoundException("Company not found for this recruiter"));
        validateSalaryRange(request);
        validateDeadline(request);
        Job job = jobMapper.toEntity(request, company);
        Job saved = jobRepository.save(job);
        return jobMapper.toResponse(saved);
    }

    @Override
    public JobResponse updateJob(Long id, User recruiter, JobRequest request) {
        return null;
    }

    @Override
    public JobResponse closeJob(Long id, User user) {
        return null;
    }
}
