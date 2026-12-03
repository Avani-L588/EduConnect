package com.educonnect.backend.controller;

import com.educonnect.backend.dto.CreateMarkRequest;
import com.educonnect.backend.entity.Mark;
import com.educonnect.backend.service.MarkService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.ResponseStatus;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/**
 * Endpoints for managing student marks.
 */
@RestController
@RequestMapping("/api/marks")
public class MarkController {

    private final MarkService markService;

    public MarkController(MarkService markService) {
        this.markService = markService;
    }

    @GetMapping
    public List<Mark> getMarks(@RequestParam(value = "q", required = false) String query) {
        return markService.findAll(query);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public Mark addMark(@Valid @RequestBody CreateMarkRequest request) {
        return markService.create(request);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void removeMark(@PathVariable Long id) {
        markService.delete(id);
    }
}
