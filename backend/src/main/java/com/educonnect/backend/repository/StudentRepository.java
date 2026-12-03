package com.educonnect.backend.repository;

import com.educonnect.backend.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface StudentRepository extends JpaRepository<Student, Long> {
    List<Student> findAllByOrderByIdAsc();
    List<Student> findByNameContainingIgnoreCaseOrEmailContainingIgnoreCaseOrderByIdAsc(String name, String email);
    Optional<Student> findByEmailIgnoreCase(String email);
    boolean existsByEmailIgnoreCase(String email);
}
