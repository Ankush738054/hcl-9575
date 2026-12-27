package org.hcl.backend.repository;

import org.hcl.backend.dto.JobApplicationStat;
import org.hcl.backend.entity.Company;
import org.hcl.backend.entity.Job;
import org.hcl.backend.enums.JobStatus;
import org.hcl.backend.enums.JobType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface JobRepository extends JpaRepository<Job, Long> {
    @EntityGraph(attributePaths = {"company"})
    @Query("""
        SELECT j FROM Job j
        WHERE j.status = :status
          AND (:keyword IS NULL
               OR LOWER(j.title) LIKE LOWER(CONCAT('%', :keyword, '%'))
               OR LOWER(j.description) LIKE LOWER(CONCAT('%', :keyword, '%')))
          AND (:location IS NULL
               OR LOWER(j.location) LIKE LOWER(CONCAT('%', :location, '%')))
          AND (:jobType IS NULL OR j.jobType = :jobType)
        """)
    Page<Job> searchOpenJobs(@Param("keyword") String keyword,
                             @Param("location") String location,
                             @Param("jobType") JobType jobType,
                             @Param("status") JobStatus status,
                             Pageable pageable);

    Page<Job> findByCompany(Company company, Pageable pageable);
    long countByStatus(JobStatus status);
    long countByCompanyIdAndStatus(Long companyId, JobStatus status);

    @Query("""
        SELECT new org.hcl.backend.dto.JobApplicationStat(j.id, j.title, COUNT(a.id))
        FROM Job j
        LEFT JOIN Application a ON a.job = j
        WHERE j.company.id = :companyId
        GROUP BY j.id, j.title
        ORDER BY COUNT(a.id) DESC, j.id DESC
        """)
    List<JobApplicationStat> findApplicationStatsByCompanyId(@Param("companyId") Long companyId);
}