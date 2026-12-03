package com.educonnect.backend.service;

import com.educonnect.backend.dto.CreateMarkRequest;
import com.educonnect.backend.entity.Mark;
import com.educonnect.backend.exception.ResourceNotFoundException;
import com.educonnect.backend.repository.MarkRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Business logic for student assessment marks.
 */
@Service
public class MarkService {

    private final MarkRepository markRepository;

    public MarkService(MarkRepository markRepository) {
        this.markRepository = markRepository;
    }

    @Transactional(readOnly = true)
    public List<Mark> findAll(String query) {
        String clean = query == null ? "" : query.trim();
        if (clean.isEmpty()) {
            return markRepository.findAllByOrderByIdAsc();
        }
        return markRepository.findByStudentContainingIgnoreCaseOrSubjectContainingIgnoreCaseOrderByIdAsc(clean, clean);
    }

    @Transactional
    public Mark create(CreateMarkRequest request) {
        double roundedScore = Math.round(request.score() * 10.0) / 10.0;
        Mark mark = new Mark(request.student().trim(), request.subject().trim(), roundedScore);
        return markRepository.save(mark);
    }

    @Transactional
    public void delete(Long id) {
        if (!markRepository.existsById(id)) {
            throw new ResourceNotFoundException("Marks record not found with id: " + id);
        }
        markRepository.deleteById(id);
    }
}
