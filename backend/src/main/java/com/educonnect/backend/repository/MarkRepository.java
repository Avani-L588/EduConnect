package com.educonnect.backend.repository;

import com.educonnect.backend.entity.Mark;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MarkRepository extends JpaRepository<Mark, Long> {
    List<Mark> findAllByOrderByIdAsc();
    List<Mark> findByStudentContainingIgnoreCaseOrSubjectContainingIgnoreCaseOrderByIdAsc(String student, String subject);
}
