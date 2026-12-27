package org.hcl.backend.repository;

import org.hcl.backend.dto.ApplicationStatusCount;
import org.hcl.backend.dto.DailyApplicationCount;
import org.hcl.backend.dto.JobApplicationCount;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface ApplicationRepository extends JpaRepository<Application, Long> {

    @Query("""
        SELECT new org.hcl.backend.dto.JobApplicationCount(a.job.id, COUNT(a))
        FROM Application a
        WHERE a.job.id IN :jobIds
        GROUP BY a.job.id
        """)
    List<JobApplicationCount> countByJobIds(@Param("jobIds") List<Long> jobIds);
    boolean existsByJobAndCandidate(Job job, User candidate);
    boolean existsByJobIdAndCandidateId(Long jobId, Long candidateId);
    boolean existsByResumeId(Long resumeId);
    @EntityGraph(attributePaths = {"job", "job.company", "resume"})
    Page<Application> findByCandidateId(Long candidateId, Pageable pageable);
    @EntityGraph(attributePaths = {"candidate", "resume"})
    Page<Application> findByJobId(Long jobId, Pageable pageable);
    @EntityGraph(attributePaths = {"candidate", "resume"})
    List<Application> findByJobId(Long jobId);

    @Query("""
        SELECT new org.hcl.backend.dto.ApplicationStatusCount(a.status, COUNT(a))
        FROM Application a
        WHERE a.job.company.id = :companyId
        GROUP BY a.status
        """)
    List<ApplicationStatusCount> countByStatusForCompany(@Param("companyId") Long companyId);

    @Query("""
        SELECT new org.hcl.backend.dto.DailyApplicationCount(CAST(a.appliedAt AS LocalDate), COUNT(a))
        FROM Application a
        WHERE a.job.company.id = :companyId
          AND a.appliedAt >= :startDateTime
        GROUP BY CAST(a.appliedAt AS LocalDate)
        ORDER BY CAST(a.appliedAt AS LocalDate) ASC
        """)
    List<DailyApplicationCount> countByDateForCompanySince(
            @Param("companyId") Long companyId,
            @Param("startDateTime") LocalDateTime startDateTime);
}