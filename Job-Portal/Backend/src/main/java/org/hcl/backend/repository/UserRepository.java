package org.hcl.backend.repository;

import org.hcl.backend.entity.User;
import org.hcl.backend.enums.Role;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface UserRepository extends JpaRepository<User, Long> {
    Optional<User> findByEmail(String email);
    boolean existsByEmail(String email);

    @Query("""
        SELECT u FROM User u
        WHERE (:role IS NULL OR u.role = :role)
          AND (:active IS NULL OR u.active = :active)
        """)
    Page<User> searchUsers(@Param("role") Role role,
                           @Param("active") Boolean active,
                           Pageable pageable);
    long countByRole(Role role);
}