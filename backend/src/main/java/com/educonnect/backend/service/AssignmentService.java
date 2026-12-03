package com.educonnect.backend.service;

import com.educonnect.backend.dto.CreateAssignmentRequest;
import com.educonnect.backend.entity.Assignment;
import com.educonnect.backend.exception.BadRequestException;
import com.educonnect.backend.exception.ResourceNotFoundException;
import com.educonnect.backend.repository.AssignmentRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;

/**
 * Business logic for coursework assignments and submission status updates.
 */
@Service
public class AssignmentService {

    private final AssignmentRepository assignmentRepository;

    public AssignmentService(AssignmentRepository assignmentRepository) {
        this.assignmentRepository = assignmentRepository;
    }

    @Transactional(readOnly = true)
    public List<Assignment> findAll(String query, String status) {
        String cleanQuery = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        String cleanStatus = status == null ? "All" : status.trim();

        return assignmentRepository.findAllByOrderByIdAsc().stream()
                .filter(a -> cleanQuery.isEmpty()
                        || a.getTitle().toLowerCase(Locale.ROOT).contains(cleanQuery)
                        || a.getSubject().toLowerCase(Locale.ROOT).contains(cleanQuery))
                .filter(a -> "All".equalsIgnoreCase(cleanStatus)
                        || a.getStatus().equalsIgnoreCase(cleanStatus))
                .toList();
    }

    @Transactional
    public Assignment create(CreateAssignmentRequest request) {
        Assignment assignment = new Assignment(
                request.title().trim(),
                request.subject().trim(),
                request.deadline(),
                "Pending"
        );
        return assignmentRepository.save(assignment);
    }

    @Transactional
    public Assignment updateStatus(Long id, String rawStatus) {
        String normalized;
        if ("Pending".equalsIgnoreCase(rawStatus.trim())) {
            normalized = "Pending";
        } else if ("Submitted".equalsIgnoreCase(rawStatus.trim())) {
            normalized = "Submitted";
        } else {
            throw new BadRequestException("Assignment status must be 'Pending' or 'Submitted'.");
        }

        Assignment assignment = assignmentRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Assignment not found with id: " + id));
        assignment.setStatus(normalized);
        return assignmentRepository.save(assignment);
    }

    @Transactional
    public void delete(Long id) {
        if (!assignmentRepository.existsById(id)) {
            throw new ResourceNotFoundException("Assignment not found with id: " + id);
        }
        assignmentRepository.deleteById(id);
    }
}
