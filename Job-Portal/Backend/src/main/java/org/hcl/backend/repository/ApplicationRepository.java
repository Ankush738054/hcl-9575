package org.hcl.backend.repository;

import org.hcl.backend.entity.Application;
import org.hcl.backend.entity.Job;
import org.hcl.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface ApplicationRepository extends JpaRepository<Application, Long> {
    boolean existsByJobAndCandidate(Job job, User candidate);
}