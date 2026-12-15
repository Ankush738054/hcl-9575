package org.hcl.basicmockito;

import org.hcl.basicmockito.entity.Student;
import org.hcl.basicmockito.repository.StudentRepository;
import org.hcl.basicmockito.service.StudentService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertSame;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BasicMockitoApplicationTests {

    @Mock
    private StudentRepository studentRepository;

    @InjectMocks
    private StudentService studentService;

    @Test
    void findByIdReturnsStudentFromRepository() {
        Student student = new Student(100L, "Ankush Singh", "ankush@example.com");
        when(studentRepository.findById(100L)).thenReturn(student);

        Student result = studentService.findById(100L);

        assertSame(student, result);
    }

    @Test
    void getStudentByEmailReturnsStudentWhenFound() {
        Student student = new Student(100L, "Ankush Singh", "ankush@example.com");
        when(studentRepository.existsByEmail("ankush@example.com"))
                .thenReturn(Optional.of(student));

        Optional<Student> result = studentService.getStudentByEmail("ankush@example.com");

        assertTrue(result.isPresent());
        assertEquals("Ankush Singh", result.orElseThrow().getName());
    }
}
