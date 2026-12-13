package org.hcl.backend.service.impl;

import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.Role;
import org.hcl.backend.exception.BadRequestException;
import org.hcl.backend.exception.ConflictException;
import org.hcl.backend.exception.ForbiddenException;
import org.hcl.backend.exception.ResourceNotFoundException;
import org.hcl.backend.mapper.JobMapper;
import org.hcl.backend.repository.CompanyRepository;
import org.hcl.backend.repository.JobRepository;
import org.hcl.backend.repository.UserRepository;
import org.hcl.backend.service.JobService;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.Optional;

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
    @Transactional
    public JobResponse updateJob(Long id, String email, JobRequest request) {
        Job job = jobRepository.findById(id).orElseThrow(()-> new ResourceNotFoundException("Job not found"));
        if (!job.getCompany().getRecruiter().getEmail().equals(email)){
            throw new ForbiddenException("You can Modify only your own jobs");
        }
        if (job.getStatus() == JobStatus.CLOSED){
            throw new ConflictException("Closed job cannot be edited");
        }
        validateSalaryRange(request);
        jobMapper.updateEntity(job,request);
        return jobMapper.toResponse(job);
    }

    @Override
    @Transactional
    public JobResponse closeJob(Long id, String email, Role role) {
        Job job = jobRepository.findById(id).orElseThrow(()-> new ResourceNotFoundException("Job not found"));
        if (role != Role.ADMIN){
            if (!job.getCompany().getRecruiter().getEmail().equals(email)){
                throw new ForbiddenException("You can modify only your own jobs");
            }
        }
        if (job.getStatus() == JobStatus.CLOSED){
            throw new ConflictException("Job is already closed");
        }
        job.setStatus(JobStatus.CLOSED);
        return jobMapper.toResponse(job);
    }

    @Override
    @Transactional(readOnly = true)
    public JobResponse getJobById(Long id) {
        Job job = jobRepository.findById(id).orElseThrow(()-> new ResourceNotFoundException("Job not found"));
        return jobMapper.toResponse(job);
    }
}
