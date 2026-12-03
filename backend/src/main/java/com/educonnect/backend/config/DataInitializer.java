package com.educonnect.backend.config;

import com.educonnect.backend.entity.Assignment;
import com.educonnect.backend.entity.Attendance;
import com.educonnect.backend.entity.Mark;
import com.educonnect.backend.entity.Note;
import com.educonnect.backend.entity.Role;
import com.educonnect.backend.entity.Student;
import com.educonnect.backend.entity.User;
import com.educonnect.backend.repository.AssignmentRepository;
import com.educonnect.backend.repository.AttendanceRepository;
import com.educonnect.backend.repository.MarkRepository;
import com.educonnect.backend.repository.NoteRepository;
import com.educonnect.backend.repository.StudentRepository;
import com.educonnect.backend.repository.UserRepository;
import com.educonnect.backend.service.AuthService;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.annotation.Order;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.nio.file.Path;
import java.nio.file.Paths;
import java.time.LocalDate;
import java.util.List;

/**
 * Seeds initial demo accounts and academic records once when tables are empty.
 */
@Component
@Order(1)
public class DataInitializer implements CommandLineRunner {

    private final UserRepository userRepository;
    private final StudentRepository studentRepository;
    private final NoteRepository noteRepository;
    private final MarkRepository markRepository;
    private final AssignmentRepository assignmentRepository;
    private final AttendanceRepository attendanceRepository;
    private final PasswordEncoder passwordEncoder;

    public DataInitializer(
            UserRepository userRepository,
            StudentRepository studentRepository,
            NoteRepository noteRepository,
            MarkRepository markRepository,
            AssignmentRepository assignmentRepository,
            AttendanceRepository attendanceRepository,
            PasswordEncoder passwordEncoder
    ) {
        this.userRepository = userRepository;
        this.studentRepository = studentRepository;
        this.noteRepository = noteRepository;
        this.markRepository = markRepository;
        this.assignmentRepository = assignmentRepository;
        this.attendanceRepository = attendanceRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        if (userRepository.count() == 0) {
            userRepository.saveAll(List.of(
                    new User("Faculty Admin", "admin@educonnect.edu", passwordEncoder.encode("Admin@123"), Role.ADMIN),
                    new User("Aarav Sharma", "aarav.sharma@educonnect.edu", passwordEncoder.encode(AuthService.DEFAULT_STUDENT_PASSWORD), Role.STUDENT),
                    new User("Priya Nair", "priya.nair@educonnect.edu", passwordEncoder.encode(AuthService.DEFAULT_STUDENT_PASSWORD), Role.STUDENT),
                    new User("Rohan Verma", "rohan.verma@educonnect.edu", passwordEncoder.encode(AuthService.DEFAULT_STUDENT_PASSWORD), Role.STUDENT)
            ));
        }

        if (studentRepository.count() == 0) {
            studentRepository.saveAll(List.of(
                    new Student("Aarav Sharma", "aarav.sharma@educonnect.edu", "1EC23CS001", "Computer Science & Engineering", "5th Semester"),
                    new Student("Priya Nair", "priya.nair@educonnect.edu", "1EC23CS002", "Computer Science & Engineering", "5th Semester"),
                    new Student("Rohan Verma", "rohan.verma@educonnect.edu", "1EC23CS003", "Computer Science & Engineering", "5th Semester")
            ));
        }

        if (noteRepository.count() == 0) {
            Path bundledDir = Paths.get("..", "frontend", "assets", "notes").toAbsolutePath().normalize();
            noteRepository.saveAll(List.of(
                    new Note("Data Structures", "dsa-notes.pdf", bundledDir.resolve("dsa-notes.pdf").toString(), LocalDate.of(2026, 11, 10), "bundled"),
                    new Note("Java Programming", "java-notes.pdf", bundledDir.resolve("java-notes.pdf").toString(), LocalDate.of(2026, 11, 12), "bundled"),
                    new Note("Database Management", "dbms-notes - Copy.pdf", bundledDir.resolve("dbms-notes - Copy.pdf").toString(), LocalDate.of(2026, 11, 15), "bundled")
            ));
        }

        if (markRepository.count() == 0) {
            markRepository.saveAll(List.of(
                    new Mark("Aarav Sharma", "Data Structures", 85.0),
                    new Mark("Aarav Sharma", "Java Programming", 90.0),
                    new Mark("Aarav Sharma", "Database Management", 78.0),
                    new Mark("Aarav Sharma", "Mathematics", 92.0)
            ));
        }

        if (assignmentRepository.count() == 0) {
            assignmentRepository.saveAll(List.of(
                    new Assignment("Array Operations", "Data Structures", LocalDate.of(2026, 12, 5), "Pending"),
                    new Assignment("Java Classes", "Java Programming", LocalDate.of(2026, 12, 8), "Submitted"),
                    new Assignment("SQL Queries", "Database Management", LocalDate.of(2026, 12, 12), "Pending")
            ));
        }

        if (attendanceRepository.count() == 0) {
            attendanceRepository.saveAll(List.of(
                    new Attendance("Data Structures", 28, 32),
                    new Attendance("Java Programming", 25, 28),
                    new Attendance("Database Management", 22, 28),
                    new Attendance("Computer Networks", 19, 27),
                    new Attendance("Mathematics", 29, 32)
            ));
        }
    }
}
