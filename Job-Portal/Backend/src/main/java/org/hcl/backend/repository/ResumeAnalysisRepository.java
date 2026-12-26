package org.hcl.backend.repository;

import org.hcl.backend.entity.ResumeAnalysis;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeAnalysisRepository extends JpaRepository<ResumeAnalysis, Long> {
    Optional<ResumeAnalysis> findFirstByResumeIdAndJobIdOrderByCreatedAtDescIdDesc(Long resumeId, Long jobId);

    Optional<ResumeAnalysis> findFirstByResumeIdAndJobIsNullOrderByCreatedAtDescIdDesc(Long resumeId);

    default Optional<ResumeAnalysis> findLatestByResumeIdAndJobId(Long resumeId, Long jobId) {
        if (jobId == null) {
            return findFirstByResumeIdAndJobIsNullOrderByCreatedAtDescIdDesc(resumeId);
        }
        return findFirstByResumeIdAndJobIdOrderByCreatedAtDescIdDesc(resumeId, jobId);
    }

    List<ResumeAnalysis> findByJobIdOrderByScoreDesc(Long jobId);

    void deleteByResumeId(Long resumeId);
}
