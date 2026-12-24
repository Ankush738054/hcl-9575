package org.hcl.backend.repository;

import jakarta.persistence.LockModeType;
import org.hcl.backend.entity.EmailVerificationOtp;
import org.hcl.backend.entity.User;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Optional;

public interface EmailVerificationOtpRepository extends JpaRepository<EmailVerificationOtp, Long> {
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    Optional<EmailVerificationOtp> findTopByUserAndUsedFalseOrderByCreatedAtDesc(User user);

    Optional<EmailVerificationOtp> findTopByUserOrderByCreatedAtDesc(User user);

    long countByUserAndCreatedAtAfter(User user, LocalDateTime since);

    @Modifying(flushAutomatically = true)
    @Query("UPDATE EmailVerificationOtp o SET o.used = true WHERE o.user = :user AND o.used = false")
    void invalidateAllUnusedByUser(@Param("user") User user);
}
