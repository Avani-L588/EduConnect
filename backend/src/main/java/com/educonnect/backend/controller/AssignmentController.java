package com.educonnect.backend.controller;

import com.educonnect.backend.dto.CreateAssignmentRequest;
import com.educonnect.backend.dto.UpdateAssignmentStatusRequest;
import com.educonnect.backend.entity.Assignment;
import com.educonnect.backend.service.AssignmentService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Endpoints for coursework assignments and status toggling.
 */
@RestController
@RequestMapping("/api/assignments")
public class AssignmentController {

    private final AssignmentService assignmentService;

    public AssignmentController(AssignmentService assignmentService) {
        this.assignmentService = assignmentService;
    }

    @GetMapping
    public List<Assignment> getAssignments(
            @RequestParam(value = "q", required = false) String query,
            @RequestParam(value = "status", required = false) String status
    ) {
        return assignmentService.findAll(query, status);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Assignment addAssignment(@Valid @RequestBody CreateAssignmentRequest request) {
        return assignmentService.create(request);
    }

    @PatchMapping("/{id}/status")
    public Assignment changeStatus(
            @PathVariable Long id,
            @Valid @RequestBody UpdateAssignmentStatusRequest request
    ) {
        return assignmentService.updateStatus(id, request.status());
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeAssignment(@PathVariable Long id) {
        assignmentService.delete(id);
    }
}
