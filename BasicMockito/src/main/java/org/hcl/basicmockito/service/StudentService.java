package org.hcl.basicmockito.service;

import org.hcl.basicmockito.entity.Student;
import org.hcl.basicmockito.repository.StudentRepository;

import java.util.Optional;

public class StudentService {
    private final StudentRepository studentRepository;

    public StudentService(StudentRepository studentRepository) {
        this.studentRepository = studentRepository;
    }

    public Optional<Student> getStudentByEmail(String email) {
        return studentRepository.existsByEmail(email);
    }

    public void deleteStudentById(Long id) {
        studentRepository.deleteById(id);
    }

    public Student findById(Long id){
        return studentRepository.findById(id);
    }
}
