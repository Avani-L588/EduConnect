package com.educonnect.backend.service;

import com.educonnect.backend.dto.NoteResponse;
import com.educonnect.backend.entity.Note;
import com.educonnect.backend.exception.BadRequestException;
import com.educonnect.backend.exception.ResourceNotFoundException;
import com.educonnect.backend.repository.NoteRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.core.io.Resource;
import org.springframework.core.io.UrlResource;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.nio.file.StandardCopyOption;
import java.time.LocalDate;
import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Handles PDF study notes persistence, safe disk storage, and streaming downloads.
 */
@Service
public class NoteService {

    private final NoteRepository noteRepository;
    private final Path uploadDir;

    public NoteService(
            NoteRepository noteRepository,
            @Value("${app.upload.dir:uploads/notes}") String uploadDir
    ) {
        this.noteRepository = noteRepository;
        this.uploadDir = Paths.get(uploadDir).toAbsolutePath().normalize();
    }

    @Transactional(readOnly = true)
    public List<NoteResponse> findAll(String subject) {
        String clean = subject == null ? "" : subject.trim();
        List<Note> notes = clean.isEmpty()
                ? noteRepository.findAllByOrderByIdAsc()
                : noteRepository.findBySubjectContainingIgnoreCaseOrderByIdAsc(clean);
        return notes.stream().map(this::toResponse).toList();
    }

    @Transactional
    public NoteResponse upload(String subject, MultipartFile file) {
        String cleanSubject = subject == null ? "" : subject.trim();
        if (cleanSubject.isEmpty()) {
            throw new BadRequestException("Please enter a subject name.");
        }
        if (file == null || file.isEmpty()) {
            throw new BadRequestException("Please select a non-empty PDF file.");
        }

        String rawName = file.getOriginalFilename() == null ? "notes.pdf" : file.getOriginalFilename();
        String safeFileName = Paths.get(rawName).getFileName().toString();
        String contentType = file.getContentType() == null ? "" : file.getContentType().toLowerCase(Locale.ROOT);
        boolean isPdf = "application/pdf".equals(contentType)
                || safeFileName.toLowerCase(Locale.ROOT).endsWith(".pdf");
        if (!isPdf) {
            throw new BadRequestException("Only PDF files (.pdf) are allowed.");
        }

        try {
            Files.createDirectories(uploadDir);
            String storedFileName = UUID.randomUUID() + ".pdf";
            Path targetPath = uploadDir.resolve(storedFileName).normalize();
            if (!targetPath.startsWith(uploadDir)) {
                throw new BadRequestException("Invalid file path.");
            }
            Files.copy(file.getInputStream(), targetPath, StandardCopyOption.REPLACE_EXISTING);

            Note note = new Note(
                    cleanSubject,
                    safeFileName,
                    targetPath.toString(),
                    LocalDate.now(),
                    "uploaded"
            );
            return toResponse(noteRepository.save(note));
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to store uploaded PDF note.", ex);
        }
    }

    @Transactional(readOnly = true)
    public NoteDownload loadPdf(Long id) {
        Note note = noteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Note not found with id: " + id));
        Path path = resolveReadablePath(note.getStoredPath());
        if (path == null) {
            throw new ResourceNotFoundException("PDF file content is not available for \"" + note.getFileName() + "\".");
        }
        try {
            Resource resource = new UrlResource(path.toUri());
            if (!resource.exists() || !resource.isReadable()) {
                throw new ResourceNotFoundException("PDF file cannot be read for \"" + note.getFileName() + "\".");
            }
            return new NoteDownload(note.getFileName(), resource);
        } catch (IOException ex) {
            throw new IllegalStateException("Failed to load PDF note.", ex);
        }
    }

    @Transactional
    public void delete(Long id) {
        Note note = noteRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Note not found with id: " + id));

        if ("uploaded".equalsIgnoreCase(note.getSource()) && note.getStoredPath() != null) {
            try {
                Path path = Paths.get(note.getStoredPath()).toAbsolutePath().normalize();
                if (path.startsWith(uploadDir)) {
                    Files.deleteIfExists(path);
                }
            } catch (IOException ignored) {
                // Keep deletion resilient even if file was manually removed.
            }
        }
        noteRepository.delete(note);
    }

    private NoteResponse toResponse(Note note) {
        return new NoteResponse(
                note.getId(),
                note.getSubject(),
                note.getFileName(),
                note.getUploadedAt(),
                note.getSource(),
                resolveReadablePath(note.getStoredPath()) != null
        );
    }

    private Path resolveReadablePath(String storedPath) {
        if (storedPath == null || storedPath.isBlank()) {
            return null;
        }
        try {
            Path path = Paths.get(storedPath).toAbsolutePath().normalize();
            if (Files.isRegularFile(path) && Files.size(path) > 0) {
                return path;
            }
        } catch (IOException ignored) {
            return null;
        }
        return null;
    }

    public record NoteDownload(String fileName, Resource resource) {
    }
}
