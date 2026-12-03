package com.educonnect.backend.service;

import com.educonnect.backend.dto.CreateStudentRequest;
import com.educonnect.backend.entity.Role;
import com.educonnect.backend.entity.Student;
import com.educonnect.backend.exception.ConflictException;
import com.educonnect.backend.exception.ResourceNotFoundException;
import com.educonnect.backend.repository.StudentRepository;
import com.educonnect.backend.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Business logic for managing enrolled students.
 */
@Service
public class StudentService {

    private static final String DEFAULT_DEPARTMENT = "Computer Science & Engineering";
    private static final String DEFAULT_SEMESTER = "5th Semester";

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final AuthService authService;

    public StudentService(
            StudentRepository studentRepository,
            UserRepository userRepository,
            AuthService authService
    ) {
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.authService = authService;
    }

    @Transactional(readOnly = true)
    public List<Student> findAll(String query) {
        String clean = query == null ? "" : query.trim();
        if (clean.isEmpty()) {
            return studentRepository.findAllByOrderByIdAsc();
        }
        return studentRepository.findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrderByIdAsc(clean, clean);
    }

    @Transactional(readOnly = true)
    public Student findByEmail(String email) {
        return studentRepository.findByEmailIgnoreCase(email.trim())
                .orElseThrow(() -> new ResourceNotFoundException("Student not found for email: " + email));
    }

    @Transactional
    public Student create(CreateStudentRequest request) {
        String name = request.name().trim();
        String email = request.email().trim().toLowerCase();

        if (studentRepository.existsByEmailIgnoreCase(email)) {
            throw new ConflictException("A student with this email already exists.");
        }

        long nextSeq = studentRepository.findAllByOrderByIdAsc().stream()
                .mapToLong(Student::getId)
                .max()
                .orElse(0L) + 1L;

        String usn = request.usn() != null && !request.usn().trim().isEmpty()
                ? request.usn().trim()
                : String.format("1EC23CS%03d", nextSeq);

        String department = request.department() != null && !request.department().trim().isEmpty()
                ? request.department().trim()
                : DEFAULT_DEPARTMENT;

        String semester = request.semester() != null && !request.semester().trim().isEmpty()
                ? request.semester().trim()
                : DEFAULT_SEMESTER;

        Student saved = studentRepository.save(new Student(name, email, usn, department, semester));
        authService.ensureStudentAccount(name, email);
        return saved;
    }

    @Transactional
    public void delete(Long id) {
        Student student = studentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Student not found with id: " + id));
        studentRepository.delete(student);
        userRepository.findByEmailIgnoreCase(student.getEmail())
                .filter(user -> user.getRole() == Role.STUDENT)
                .ifPresent(userRepository::delete);
    }
}
