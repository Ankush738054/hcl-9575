package org.hcl.backend.repository;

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
}