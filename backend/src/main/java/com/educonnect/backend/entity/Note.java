package com.educonnect.backend.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.GenerationType;
import jakarta.persistence.Id;
import jakarta.persistence.Table;
import jakarta.validation.constraints.NotBlank;

import java.time.LocalDate;

/**
 * Study note metadata persisted in MySQL with optional PDF file reference on disk.
 */
@Entity
@Table(name = "notes")
public class Note {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @NotBlank
    @Column(nullable = false, length = 120)
    private String subject;

    @NotBlank
    @Column(name = "file_name", nullable = false, length = 255)
    private String fileName;

    @JsonIgnore
    @Column(name = "stored_path", length = 500)
    private String storedPath;

    @Column(name = "uploaded_at", nullable = false)
    private LocalDate uploadedAt;

    @Column(nullable = false, length = 30)
    private String source;

    public Note() {
    }

    public Note(String subject, String fileName, String storedPath, LocalDate uploadedAt, String source) {
        this.subject = subject;
        this.fileName = fileName;
        this.storedPath = storedPath;
        this.uploadedAt = uploadedAt;
        this.source = source;
    }

    public Long getId() {
        return id;
    }

    public String getSubject() {
        return subject;
    }

    public void setSubject(String subject) {
        this.subject = subject;
    }

    public String getFileName() {
        return fileName;
    }

    public void setFileName(String fileName) {
        this.fileName = fileName;
    }

    public String getStoredPath() {
        return storedPath;
    }

    public void setStoredPath(String storedPath) {
        this.storedPath = storedPath;
    }

    public LocalDate getUploadedAt() {
        return uploadedAt;
    }

    public void setUploadedAt(LocalDate uploadedAt) {
        this.uploadedAt = uploadedAt;
    }

    public String getSource() {
        return source;
    }

    public void setSource(String source) {
        this.source = source;
    }
}
