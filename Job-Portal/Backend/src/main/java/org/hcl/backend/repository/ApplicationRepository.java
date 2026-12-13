package org.hcl.backend.repository;

import org.hcl.backend.dto.JobApplicationCount;
import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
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
}