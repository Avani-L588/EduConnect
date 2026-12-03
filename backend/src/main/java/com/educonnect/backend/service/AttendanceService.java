package com.educonnect.backend.service;

import com.educonnect.backend.dto.AttendanceRequest;
import com.educonnect.backend.entity.Attendance;
import com.educonnect.backend.exception.BadRequestException;
import com.educonnect.backend.exception.ConflictException;
import com.educonnect.backend.exception.ResourceNotFoundException;
import com.educonnect.backend.repository.AttendanceRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;

/**
 * Business logic for subject attendance records.
 */
@Service
public class AttendanceService {

    private final AttendanceRepository attendanceRepository;

    public AttendanceService(AttendanceRepository attendanceRepository) {
        this.attendanceRepository = attendanceRepository;
    }

    @Transactional(readOnly = true)
    public List<Attendance> findAll() {
        return attendanceRepository.findAllByOrderByIdAsc();
    }

    @Transactional
    public Attendance create(AttendanceRequest request) {
        validateCounts(request.attended(), request.total());
        String subject = request.subject().trim();
        if (attendanceRepository.existsBySubjectIgnoreCase(subject)) {
            throw new ConflictException("Attendance record already exists for subject: " + subject);
        }
        return attendanceRepository.save(new Attendance(subject, request.attended(), request.total()));
    }

    @Transactional
    public Attendance update(Long id, AttendanceRequest request) {
        validateCounts(request.attended(), request.total());
        Attendance record = attendanceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Attendance record not found with id: " + id));
        String cleanSubject = request.subject().trim();
        if (!record.getSubject().equalsIgnoreCase(cleanSubject)
                && attendanceRepository.existsBySubjectIgnoreCase(cleanSubject)) {
            throw new ConflictException("Attendance record already exists for subject: " + cleanSubject);
        }
        record.setSubject(cleanSubject);
        record.setAttended(request.attended());
        record.setTotal(request.total());
        return attendanceRepository.save(record);
    }

    @Transactional
    public void delete(Long id) {
        if (!attendanceRepository.existsById(id)) {
            throw new ResourceNotFoundException("Attendance record not found with id: " + id);
        }
        attendanceRepository.deleteById(id);
    }

    private void validateCounts(int attended, int total) {
        if (attended > total) {
            throw new BadRequestException("Attended classes cannot exceed total classes.");
        }
    }
}
