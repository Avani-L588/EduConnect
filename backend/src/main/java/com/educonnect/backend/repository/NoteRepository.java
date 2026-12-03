package com.educonnect.backend.repository;

import com.educonnect.backend.entity.Note;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface NoteRepository extends JpaRepository<Note, Long> {
    List<Note> findAllByOrderByIdAsc();
    List<Note> findBySubjectContainingIgnoreCaseOrderByIdAsc(String subject);
}
