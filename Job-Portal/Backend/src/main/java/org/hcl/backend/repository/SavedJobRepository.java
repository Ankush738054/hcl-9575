// Spring Data repository for SavedJob queries with job and company fetching.
package org.hcl.backend.repository;

import org.hcl.backend.entity.SavedJob;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface SavedJobRepository extends JpaRepository<SavedJob, Long> {
    @EntityGraph(attributePaths = {"job", "job.company"})
    Page<SavedJob> findByCandidateId(Long candidateId, Pageable pageable);

    boolean existsByCandidateIdAndJobId(Long candidateId, Long jobId);

    Optional<SavedJob> findByCandidateIdAndJobId(Long candidateId, Long jobId);
}
