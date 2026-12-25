package org.hcl.backend.mapper;

import org.hcl.backend.dto.JobRequest;
import org.hcl.backend.dto.JobResponse;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.springframework.stereotype.Component;

@Component
public class JobMapper {
    public JobResponse toResponse(Job job){
        Company company = job.getCompany();
        String companyLogoUrl = (company.getLogoFileName() != null && !company.getLogoFileName().isBlank())
                ? "/api/v1/companies/" + company.getId() + "/logo"
                : null;
        return new JobResponse(
                job.getId(),
                job.getTitle(),
                job.getDescription(),
                job.getLocation(),
                job.getJobType(),
                job.getSalaryMin(),
                job.getSalaryMax(),
                job.getExperienceRequired(),
                job.getSkillsRequired(),
                job.getDeadline(),
                job.getStatus(),
                company.getName(),
                company.getId(),
                companyLogoUrl,
                job.getCreatedAt()
        );
    }
    public Job toEntity(JobRequest request, Company company){
        Job job = new Job();
        job.setCompany(company);
        job.setTitle(request.title());
        job.setDescription(request.description());
        job.setLocation(request.location());
        job.setJobType(request.jobType());
        job.setSalaryMin(request.salaryMin());
        job.setSalaryMax(request.salaryMax());
        job.setExperienceRequired(request.experienceRequired());
        job.setSkillsRequired(request.skillsRequired());
        job.setDeadline(request.deadline());
        return job;
    }

    public void updateEntity(Job job, JobRequest request){
        job.setTitle(request.title());
        job.setDescription(request.description());
        job.setLocation(request.location());
        job.setJobType(request.jobType());
        job.setSalaryMin(request.salaryMin());
        job.setSalaryMax(request.salaryMax());
        job.setExperienceRequired(request.experienceRequired());
        job.setSkillsRequired(request.skillsRequired());
        job.setDeadline(request.deadline());
    }
}
