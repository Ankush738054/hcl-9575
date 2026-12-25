package org.hcl.backend.repository;

import org.hcl.backend.entity.Resume;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface ResumeRepository extends JpaRepository<Resume, Long> {
    List<Resume> findByCandidateIdAndDeletedFalseOrderByUploadedAtDesc(Long candidateId);

    long countByCandidateIdAndDeletedFalse(Long candidateId);

    Optional<Resume> findByIdAndCandidateIdAndDeletedFalse(Long id, Long candidateId);
}
