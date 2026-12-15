package org.hcl.basicmockito.repository;

import org.hcl.basicmockito.entity.Student;

import java.util.Optional;

public interface StudentRepository {
    Optional<Student> existsByEmail(String email);
    void deleteById(Long id);

    Student findById(Long id);
}
