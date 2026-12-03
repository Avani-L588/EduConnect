/* EduConnect - Admin Dashboard Logic (Backend API Connected) */

(function () {
    "use strict";

    const EC = window.EduConnect;
    if (!EC) {
        console.error("EduConnect shared API module not loaded.");
        return;
    }

    document.addEventListener("DOMContentLoaded", async function () {
        EC.initDashboardNavigation();

        const authSession = await EC.requireAuth("ADMIN");
        if (!authSession) {
            return;
        }

        const state = {
            students: [],
            notes: [],
            marks: [],
            assignments: [],
            attendance: []
        };

        /* Session label */
        const sessionLabel = document.getElementById("admin-session-label");
        if (sessionLabel && authSession.user) {
            sessionLabel.textContent = authSession.user.email || authSession.user.name;
        }

        /* Stat elements */
        const statStudents = document.getElementById("stat-students");
        const statNotes = document.getElementById("stat-notes");
        const statMarks = document.getElementById("stat-marks");
        const statAssignments = document.getElementById("stat-assignments");

        /* Form & list elements - Students */
        const addStudentForm = document.getElementById("add-student-form");
        const addStudentBtn = document.getElementById("add-student-btn");
        const studentNameInput = document.getElementById("student-name");
        const studentEmailInput = document.getElementById("new-student-email");
        const studentUsnInput = document.getElementById("student-usn");
        const studentDeptInput = document.getElementById("student-dept");
        const studentFeedback = document.getElementById("student-feedback");
        const searchStudentsInput = document.getElementById("search-students");
        const studentListContainer = document.getElementById("admin-student-list");

        /* Form & list elements - Notes */
        const uploadNoteForm = document.getElementById("upload-note-form");
        const uploadNoteBtn = document.getElementById("upload-note-btn");
        const noteSubjectInput = document.getElementById("note-subject");
        const noteFileInput = document.getElementById("note-file");
        const notesFeedback = document.getElementById("notes-feedback");
        const searchNotesInput = document.getElementById("search-admin-notes");
        const notesListContainer = document.getElementById("admin-notes-list");

        /* Form & list elements - Marks */
        const addMarksForm = document.getElementById("add-marks-form");
        const addMarksBtn = document.getElementById("add-marks-btn");
        const marksStudentInput = document.getElementById("marks-student");
        const marksSubjectInput = document.getElementById("marks-subject");
        const marksScoreInput = document.getElementById("marks-score");
        const marksFeedback = document.getElementById("marks-feedback");
        const searchMarksInput = document.getElementById("search-admin-marks");
        const marksListContainer = document.getElementById("admin-marks-list");

        /* Form & list elements - Assignments */
        const addAssignmentForm = document.getElementById("add-assignment-form");
        const addAssignmentBtn = document.getElementById("add-assignment-btn");
        const assignmentTitleInput = document.getElementById("assignment-title");
        const assignmentSubjectInput = document.getElementById("assignment-subject");
        const assignmentDeadlineInput = document.getElementById("assignment-deadline");
        const assignmentFeedback = document.getElementById("assignment-feedback");
        const searchAssignmentsInput = document.getElementById("search-admin-assignments");
        const filterAssignmentsSelect = document.getElementById("filter-admin-assignments-status");
        const assignmentsListContainer = document.getElementById("admin-assignments-list");

        /* Form & list elements - Attendance */
        const addAttendanceForm = document.getElementById("add-attendance-form");
        const addAttendanceBtn = document.getElementById("add-attendance-btn");
        const attendanceSubjectInput = document.getElementById("attendance-subject");
        const attendanceAttendedInput = document.getElementById("attendance-attended");
        const attendanceTotalInput = document.getElementById("attendance-total");
        const attendanceFeedback = document.getElementById("attendance-feedback");
        const searchAttendanceInput = document.getElementById("search-admin-attendance");
        const attendanceListContainer = document.getElementById("admin-attendance-list");

        /* Reusable helper to create a responsive table */
        function createTable(headers) {
            const wrapper = document.createElement("div");
            wrapper.className = "table-responsive";

            const table = document.createElement("table");
            table.className = "data-table";

            const thead = document.createElement("thead");
            const headerRow = document.createElement("tr");
            headers.forEach(function (label) {
                const th = document.createElement("th");
                th.scope = "col";
                th.textContent = label;
                headerRow.appendChild(th);
            });
            thead.appendChild(headerRow);
            table.appendChild(thead);

            const tbody = document.createElement("tbody");
            table.appendChild(tbody);
            wrapper.appendChild(table);

            return { wrapper: wrapper, tbody: tbody };
        }

        function createDeleteButton(label, onClick) {
            const btn = document.createElement("button");
            btn.type = "button";
            btn.className = "btn btn-danger btn-xs";
            btn.textContent = "Delete";
            btn.setAttribute("aria-label", label);
            btn.addEventListener("click", onClick);
            return btn;
        }

        function updateStats() {
            if (statStudents) statStudents.textContent = String(state.students.length);
            if (statNotes) statNotes.textContent = String(state.notes.length);
            if (statMarks) statMarks.textContent = String(state.marks.length);
            if (statAssignments) statAssignments.textContent = String(state.assignments.length);
        }

        /* ---------------- Render Students ---------------- */
        function renderStudents() {
            const students = state.students;
            const query = searchStudentsInput ? searchStudentsInput.value.trim().toLowerCase() : "";

            const filtered = students.filter(function (student) {
                if (!query) return true;
                return (
                    student.name.toLowerCase().includes(query) ||
                    student.email.toLowerCase().includes(query)
                );
            });

            studentListContainer.textContent = "";

            if (students.length === 0) {
                studentListContainer.appendChild(EC.createEmptyState("No students added yet."));
                return;
            }
            if (filtered.length === 0) {
                studentListContainer.appendChild(EC.createEmptyState("No students match your search."));
                return;
            }

            const tableObj = createTable(["Name", "Email", "USN", "Department", "Action"]);

            filtered.forEach(function (student) {
                const tr = document.createElement("tr");

                const tdName = document.createElement("td");
                tdName.textContent = student.name;

                const tdEmail = document.createElement("td");
                tdEmail.textContent = student.email;

                const tdUsn = document.createElement("td");
                tdUsn.textContent = student.usn || "-";

                const tdDept = document.createElement("td");
                tdDept.textContent = student.department || "-";

                const tdAction = document.createElement("td");
                tdAction.appendChild(
                    createDeleteButton("Delete student " + student.name, async function () {
                        if (!window.confirm(`Delete student "${student.name}" (${student.email})?`)) {
                            return;
                        }
                        try {
                            await EC.apiRequest(`/students/${student.id}`, { method: "DELETE" });
                            state.students = state.students.filter(function (item) {
                                return item.id !== student.id;
                            });
                            EC.showFeedback(studentFeedback, "Student record deleted.", "success");
                            renderAll();
                        } catch (error) {
                            EC.showFeedback(
                                studentFeedback,
                                error.message || "Failed to delete student.",
                                "error"
                            );
                        }
                    })
                );

                tr.appendChild(tdName);
                tr.appendChild(tdEmail);
                tr.appendChild(tdUsn);
                tr.appendChild(tdDept);
                tr.appendChild(tdAction);
                tableObj.tbody.appendChild(tr);
            });

            studentListContainer.appendChild(tableObj.wrapper);
        }

        /* ---------------- Render Notes ---------------- */
        function renderNotes() {
            const notes = state.notes;
            const query = searchNotesInput ? searchNotesInput.value.trim().toLowerCase() : "";

            const filtered = notes.filter(function (note) {
                if (!query) return true;
                return note.subject.toLowerCase().includes(query);
            });

            notesListContainer.textContent = "";

            if (notes.length === 0) {
                notesListContainer.appendChild(EC.createEmptyState("No study notes uploaded yet."));
                return;
            }
            if (filtered.length === 0) {
                notesListContainer.appendChild(EC.createEmptyState("No notes match that subject."));
                return;
            }

            const tableObj = createTable(["Subject", "PDF Filename", "Source", "Action"]);

            filtered.forEach(function (note) {
                const tr = document.createElement("tr");

                const tdSubject = document.createElement("td");
                tdSubject.textContent = note.subject;

                const tdFile = document.createElement("td");
                tdFile.textContent = note.fileName;

                const tdSource = document.createElement("td");
                const badge = document.createElement("span");
                badge.className = "status-badge " + (note.downloadable ? "status-submitted" : "status-info");
                badge.textContent = note.downloadable
                    ? (note.source === "bundled" ? "Bundled PDF" : "Uploaded PDF")
                    : "Placeholder (0 B)";
                tdSource.appendChild(badge);

                const tdAction = document.createElement("td");
                const actionGroup = document.createElement("div");
                actionGroup.style.display = "inline-flex";
                actionGroup.style.gap = "6px";
                actionGroup.style.flexWrap = "wrap";

                if (note.downloadable) {
                    const viewBtn = document.createElement("button");
                    viewBtn.type = "button";
                    viewBtn.className = "btn btn-secondary btn-xs";
                    viewBtn.textContent = "View";
                    viewBtn.addEventListener("click", async function () {
                        try {
                            await EC.downloadProtectedFile(`/notes/${note.id}/download`, note.fileName);
                        } catch (error) {
                            EC.showFeedback(
                                notesFeedback,
                                error.message || "Failed to open PDF note.",
                                "error"
                            );
                        }
                    });
                    actionGroup.appendChild(viewBtn);
                }

                actionGroup.appendChild(
                    createDeleteButton("Delete note " + note.fileName, async function () {
                        if (!window.confirm(`Delete notes "${note.fileName}" for ${note.subject}?`)) {
                            return;
                        }
                        try {
                            await EC.apiRequest(`/notes/${note.id}`, { method: "DELETE" });
                            state.notes = state.notes.filter(function (item) {
                                return item.id !== note.id;
                            });
                            EC.showFeedback(notesFeedback, "Note entry deleted.", "success");
                            renderAll();
                        } catch (error) {
                            EC.showFeedback(
                                notesFeedback,
                                error.message || "Failed to delete note.",
                                "error"
                            );
                        }
                    })
                );

                tdAction.appendChild(actionGroup);

                tr.appendChild(tdSubject);
                tr.appendChild(tdFile);
                tr.appendChild(tdSource);
                tr.appendChild(tdAction);
                tableObj.tbody.appendChild(tr);
            });

            notesListContainer.appendChild(tableObj.wrapper);
        }

        /* ---------------- Render Marks ---------------- */
        function renderMarks() {
            const marks = state.marks;
            const query = searchMarksInput ? searchMarksInput.value.trim().toLowerCase() : "";

            const filtered = marks.filter(function (mark) {
                if (!query) return true;
                return (
                    mark.student.toLowerCase().includes(query) ||
                    mark.subject.toLowerCase().includes(query)
                );
            });

            marksListContainer.textContent = "";

            if (marks.length === 0) {
                marksListContainer.appendChild(EC.createEmptyState("No marks recorded yet."));
                return;
            }
            if (filtered.length === 0) {
                marksListContainer.appendChild(EC.createEmptyState("No marks match your search."));
                return;
            }

            const tableObj = createTable(["Student", "Subject", "Score", "Action"]);

            filtered.forEach(function (mark) {
                const tr = document.createElement("tr");

                const tdStudent = document.createElement("td");
                tdStudent.textContent = mark.student;

                const tdSubject = document.createElement("td");
                tdSubject.textContent = mark.subject;

                const tdScore = document.createElement("td");
                const scoreBadge = document.createElement("span");
                scoreBadge.className = "score-pill";
                scoreBadge.textContent = `${mark.score}/100`;
                tdScore.appendChild(scoreBadge);

                const tdAction = document.createElement("td");
                tdAction.appendChild(
                    createDeleteButton("Delete marks for " + mark.student, async function () {
                        if (
                            !window.confirm(
                                `Delete marks for "${mark.student}" in ${mark.subject} (${mark.score}/100)?`
                            )
                        ) {
                            return;
                        }
                        try {
                            await EC.apiRequest(`/marks/${mark.id}`, { method: "DELETE" });
                            state.marks = state.marks.filter(function (item) {
                                return item.id !== mark.id;
                            });
                            EC.showFeedback(marksFeedback, "Marks record deleted.", "success");
                            renderAll();
                        } catch (error) {
                            EC.showFeedback(
                                marksFeedback,
                                error.message || "Failed to delete marks record.",
                                "error"
                            );
                        }
                    })
                );

                tr.appendChild(tdStudent);
                tr.appendChild(tdSubject);
                tr.appendChild(tdScore);
                tr.appendChild(tdAction);
                tableObj.tbody.appendChild(tr);
            });

            marksListContainer.appendChild(tableObj.wrapper);
        }

        /* ---------------- Render Assignments ---------------- */
        function renderAssignments() {
            const assignments = state.assignments;
            const query = searchAssignmentsInput
                ? searchAssignmentsInput.value.trim().toLowerCase()
                : "";
            const statusFilter = filterAssignmentsSelect ? filterAssignmentsSelect.value : "All";

            const filtered = assignments.filter(function (assignment) {
                const matchesQuery =
                    !query ||
                    assignment.title.toLowerCase().includes(query) ||
                    assignment.subject.toLowerCase().includes(query);
                const matchesStatus = statusFilter === "All" || assignment.status === statusFilter;
                return matchesQuery && matchesStatus;
            });

            assignmentsListContainer.textContent = "";

            if (assignments.length === 0) {
                assignmentsListContainer.appendChild(
                    EC.createEmptyState("No assignments created yet.")
                );
                return;
            }
            if (filtered.length === 0) {
                assignmentsListContainer.appendChild(
                    EC.createEmptyState("No assignments match the current search or filter.")
                );
                return;
            }

            const tableObj = createTable(["Title", "Subject", "Deadline", "Status", "Action"]);

            filtered.forEach(function (assignment) {
                const tr = document.createElement("tr");

                const tdTitle = document.createElement("td");
                tdTitle.textContent = assignment.title;

                const tdSubject = document.createElement("td");
                tdSubject.textContent = assignment.subject;

                const tdDeadline = document.createElement("td");
                tdDeadline.textContent = EC.formatDate(assignment.deadline);

                const tdStatus = document.createElement("td");
                const statusBadge = document.createElement("span");
                statusBadge.className =
                    "status-badge " +
                    (assignment.status === "Submitted" ? "status-submitted" : "status-pending");
                statusBadge.textContent = assignment.status;
                tdStatus.appendChild(statusBadge);

                const tdAction = document.createElement("td");
                tdAction.appendChild(
                    createDeleteButton("Delete assignment " + assignment.title, async function () {
                        if (
                            !window.confirm(
                                `Delete assignment "${assignment.title}" (${assignment.subject})?`
                            )
                        ) {
                            return;
                        }
                        try {
                            await EC.apiRequest(`/assignments/${assignment.id}`, { method: "DELETE" });
                            state.assignments = state.assignments.filter(function (item) {
                                return item.id !== assignment.id;
                            });
                            EC.showFeedback(assignmentFeedback, "Assignment deleted.", "success");
                            renderAll();
                        } catch (error) {
                            EC.showFeedback(
                                assignmentFeedback,
                                error.message || "Failed to delete assignment.",
                                "error"
                            );
                        }
                    })
                );

                tr.appendChild(tdTitle);
                tr.appendChild(tdSubject);
                tr.appendChild(tdDeadline);
                tr.appendChild(tdStatus);
                tr.appendChild(tdAction);
                tableObj.tbody.appendChild(tr);
            });

            assignmentsListContainer.appendChild(tableObj.wrapper);
        }

        /* ---------------- Render Attendance ---------------- */
        function renderAttendance() {
            if (!attendanceListContainer) {
                return;
            }
            const records = state.attendance;
            const query = searchAttendanceInput ? searchAttendanceInput.value.trim().toLowerCase() : "";

            const filtered = records.filter(function (record) {
                if (!query) return true;
                return record.subject.toLowerCase().includes(query);
            });

            attendanceListContainer.textContent = "";

            if (records.length === 0) {
                attendanceListContainer.appendChild(EC.createEmptyState("No attendance records added yet."));
                return;
            }
            if (filtered.length === 0) {
                attendanceListContainer.appendChild(EC.createEmptyState("No attendance records match that subject."));
                return;
            }

            const tableObj = createTable(["Subject", "Classes", "Percentage", "Action"]);

            filtered.forEach(function (record) {
                const tr = document.createElement("tr");
                const attended = Number(record.attended) || 0;
                const total = Number(record.total) || 0;
                const pct = total > 0 ? Math.round((attended / total) * 100) : 0;

                const tdSubject = document.createElement("td");
                tdSubject.textContent = record.subject;

                const tdClasses = document.createElement("td");
                tdClasses.textContent = `${attended}/${total}`;

                const tdPct = document.createElement("td");
                const pctBadge = document.createElement("span");
                pctBadge.className = "status-badge " + (pct >= 75 ? "status-submitted" : "status-pending");
                pctBadge.textContent = `${pct}%`;
                tdPct.appendChild(pctBadge);

                const tdAction = document.createElement("td");
                const actionGroup = document.createElement("div");
                actionGroup.style.display = "inline-flex";
                actionGroup.style.gap = "6px";
                actionGroup.style.flexWrap = "wrap";

                async function updateAttendanceCounts(nextAttended, nextTotal) {
                    try {
                        const updated = await EC.apiRequest(`/attendance/${record.id}`, {
                            method: "PUT",
                            body: {
                                subject: record.subject,
                                attended: nextAttended,
                                total: nextTotal
                            }
                        });
                        state.attendance = state.attendance.map(function (item) {
                            return item.id === updated.id ? updated : item;
                        });
                        EC.showFeedback(
                            attendanceFeedback,
                            `Updated ${updated.subject} attendance to ${updated.attended}/${updated.total}.`,
                            "success"
                        );
                        renderAll();
                    } catch (error) {
                        EC.showFeedback(
                            attendanceFeedback,
                            error.message || "Failed to update attendance.",
                            "error"
                        );
                    }
                }

                const presentBtn = document.createElement("button");
                presentBtn.type = "button";
                presentBtn.className = "btn btn-secondary btn-xs";
                presentBtn.textContent = "+1 Present";
                presentBtn.addEventListener("click", function () {
                    updateAttendanceCounts(attended + 1, total + 1);
                });

                const absentBtn = document.createElement("button");
                absentBtn.type = "button";
                absentBtn.className = "btn btn-secondary btn-xs";
                absentBtn.textContent = "+1 Absent";
                absentBtn.addEventListener("click", function () {
                    updateAttendanceCounts(attended, total + 1);
                });

                const deleteBtn = createDeleteButton("Delete attendance " + record.subject, async function () {
                    if (!window.confirm(`Delete attendance record for "${record.subject}"?`)) {
                        return;
                    }
                    try {
                        await EC.apiRequest(`/attendance/${record.id}`, { method: "DELETE" });
                        state.attendance = state.attendance.filter(function (item) {
                            return item.id !== record.id;
                        });
                        EC.showFeedback(attendanceFeedback, "Attendance record deleted.", "success");
                        renderAll();
                    } catch (error) {
                        EC.showFeedback(
                            attendanceFeedback,
                            error.message || "Failed to delete attendance record.",
                            "error"
                        );
                    }
                });

                actionGroup.appendChild(presentBtn);
                actionGroup.appendChild(absentBtn);
                actionGroup.appendChild(deleteBtn);
                tdAction.appendChild(actionGroup);

                tr.appendChild(tdSubject);
                tr.appendChild(tdClasses);
                tr.appendChild(tdPct);
                tr.appendChild(tdAction);
                tableObj.tbody.appendChild(tr);
            });

            attendanceListContainer.appendChild(tableObj.wrapper);
        }

        function renderAll() {
            updateStats();
            renderStudents();
            renderNotes();
            renderMarks();
            renderAssignments();
            renderAttendance();
        }

        async function loadAllData() {
            try {
                const results = await Promise.all([
                    EC.apiRequest("/students"),
                    EC.apiRequest("/notes"),
                    EC.apiRequest("/marks"),
                    EC.apiRequest("/assignments"),
                    EC.apiRequest("/attendance")
                ]);
                state.students = Array.isArray(results[0]) ? results[0] : [];
                state.notes = Array.isArray(results[1]) ? results[1] : [];
                state.marks = Array.isArray(results[2]) ? results[2] : [];
                state.assignments = Array.isArray(results[3]) ? results[3] : [];
                state.attendance = Array.isArray(results[4]) ? results[4] : [];
                renderAll();
            } catch (error) {
                EC.showFeedback(
                    studentFeedback,
                    error.message || "Failed to load data from EduConnect backend.",
                    "error"
                );
            }
        }

        /* ---------------- Form Handlers ---------------- */
        if (addStudentForm) {
            addStudentForm.addEventListener("submit", async function (event) {
                event.preventDefault();

                const name = studentNameInput.value.trim();
                const email = studentEmailInput.value.trim();
                const usn = studentUsnInput ? studentUsnInput.value.trim() : "";
                const dept = studentDeptInput ? studentDeptInput.value.trim() : "";

                if (name === "" || email === "") {
                    EC.showFeedback(studentFeedback, "Please enter both student name and email.", "error");
                    return;
                }
                if (!EC.isValidEmail(email)) {
                    EC.showFeedback(studentFeedback, "Please enter a valid student email address.", "error");
                    return;
                }

                const origLabel = addStudentBtn ? addStudentBtn.textContent : "";
                if (addStudentBtn) {
                    addStudentBtn.disabled = true;
                    addStudentBtn.textContent = "Adding...";
                }

                try {
                    const created = await EC.apiRequest("/students", {
                        method: "POST",
                        body: {
                            name: name,
                            email: email,
                            usn: usn || null,
                            department: dept || null
                        }
                    });
                    state.students.push(created);
                    EC.showFeedback(
                        studentFeedback,
                        `Added student "${created.name}" (${created.usn}) successfully. Login enabled with default student password.`,
                        "success"
                    );
                    addStudentForm.reset();
                    renderAll();
                } catch (error) {
                    EC.showFeedback(
                        studentFeedback,
                        error.message || "Failed to add student.",
                        "error"
                    );
                } finally {
                    if (addStudentBtn) {
                        addStudentBtn.disabled = false;
                        addStudentBtn.textContent = origLabel;
                    }
                }
            });
        }

        if (uploadNoteForm) {
            uploadNoteForm.addEventListener("submit", async function (event) {
                event.preventDefault();

                const subject = noteSubjectInput.value.trim();
                const file = noteFileInput.files[0];

                if (subject === "" || !file) {
                    EC.showFeedback(
                        notesFeedback,
                        "Please enter a subject name and select a PDF file.",
                        "error"
                    );
                    return;
                }

                const isPdf =
                    file.type === "application/pdf" || file.name.toLowerCase().endsWith(".pdf");
                if (!isPdf) {
                    EC.showFeedback(notesFeedback, "Only PDF files (.pdf) are allowed.", "error");
                    return;
                }

                const formData = new FormData();
                formData.append("subject", subject);
                formData.append("file", file);

                const origLabel = uploadNoteBtn ? uploadNoteBtn.textContent : "";
                if (uploadNoteBtn) {
                    uploadNoteBtn.disabled = true;
                    uploadNoteBtn.textContent = "Uploading...";
                }

                try {
                    const created = await EC.apiRequest("/notes", {
                        method: "POST",
                        body: formData
                    });
                    state.notes.push(created);
                    EC.showFeedback(
                        notesFeedback,
                        `Uploaded note "${created.fileName}" for ${created.subject}.`,
                        "success"
                    );
                    uploadNoteForm.reset();
                    renderAll();
                } catch (error) {
                    EC.showFeedback(
                        notesFeedback,
                        error.message || "Failed to upload PDF note.",
                        "error"
                    );
                } finally {
                    if (uploadNoteBtn) {
                        uploadNoteBtn.disabled = false;
                        uploadNoteBtn.textContent = origLabel;
                    }
                }
            });
        }

        if (addMarksForm) {
            addMarksForm.addEventListener("submit", async function (event) {
                event.preventDefault();

                const student = marksStudentInput.value.trim();
                const subject = marksSubjectInput.value.trim();
                const rawScore = marksScoreInput.value.trim();
                const numericScore = Number(rawScore);

                if (student === "" || subject === "" || rawScore === "") {
                    EC.showFeedback(
                        marksFeedback,
                        "Please enter student name, subject, and marks.",
                        "error"
                    );
                    return;
                }

                if (Number.isNaN(numericScore) || numericScore < 0 || numericScore > 100) {
                    EC.showFeedback(marksFeedback, "Marks must be a number between 0 and 100.", "error");
                    return;
                }

                const origLabel = addMarksBtn ? addMarksBtn.textContent : "";
                if (addMarksBtn) {
                    addMarksBtn.disabled = true;
                    addMarksBtn.textContent = "Saving...";
                }

                try {
                    const created = await EC.apiRequest("/marks", {
                        method: "POST",
                        body: {
                            student: student,
                            subject: subject,
                            score: numericScore
                        }
                    });
                    state.marks.push(created);
                    EC.showFeedback(
                        marksFeedback,
                        `Added ${created.score}/100 for ${created.student} in ${created.subject}.`,
                        "success"
                    );
                    addMarksForm.reset();
                    renderAll();
                } catch (error) {
                    EC.showFeedback(
                        marksFeedback,
                        error.message || "Failed to add marks.",
                        "error"
                    );
                } finally {
                    if (addMarksBtn) {
                        addMarksBtn.disabled = false;
                        addMarksBtn.textContent = origLabel;
                    }
                }
            });
        }

        if (addAssignmentForm) {
            addAssignmentForm.addEventListener("submit", async function (event) {
                event.preventDefault();

                const title = assignmentTitleInput.value.trim();
                const subject = assignmentSubjectInput.value.trim();
                const deadline = assignmentDeadlineInput.value;

                if (title === "" || subject === "" || deadline === "") {
                    EC.showFeedback(
                        assignmentFeedback,
                        "Please enter assignment title, subject, and submission deadline.",
                        "error"
                    );
                    return;
                }

                const origLabel = addAssignmentBtn ? addAssignmentBtn.textContent : "";
                if (addAssignmentBtn) {
                    addAssignmentBtn.disabled = true;
                    addAssignmentBtn.textContent = "Saving...";
                }

                try {
                    const created = await EC.apiRequest("/assignments", {
                        method: "POST",
                        body: {
                            title: title,
                            subject: subject,
                            deadline: deadline
                        }
                    });
                    state.assignments.push(created);
                    EC.showFeedback(
                        assignmentFeedback,
                        `Assignment "${created.title}" added for ${created.subject}.`,
                        "success"
                    );
                    addAssignmentForm.reset();
                    renderAll();
                } catch (error) {
                    EC.showFeedback(
                        assignmentFeedback,
                        error.message || "Failed to add assignment.",
                        "error"
                    );
                } finally {
                    if (addAssignmentBtn) {
                        addAssignmentBtn.disabled = false;
                        addAssignmentBtn.textContent = origLabel;
                    }
                }
            });
        }

        if (addAttendanceForm) {
            addAttendanceForm.addEventListener("submit", async function (event) {
                event.preventDefault();

                const subject = attendanceSubjectInput.value.trim();
                const attendedRaw = attendanceAttendedInput.value.trim();
                const totalRaw = attendanceTotalInput.value.trim();
                const attended = Number(attendedRaw);
                const total = Number(totalRaw);

                if (subject === "" || attendedRaw === "" || totalRaw === "") {
                    EC.showFeedback(
                        attendanceFeedback,
                        "Please enter subject, attended classes, and total classes.",
                        "error"
                    );
                    return;
                }
                if (!Number.isInteger(attended) || !Number.isInteger(total) || attended < 0 || total < 0) {
                    EC.showFeedback(
                        attendanceFeedback,
                        "Class counts must be non-negative whole numbers.",
                        "error"
                    );
                    return;
                }
                if (attended > total) {
                    EC.showFeedback(
                        attendanceFeedback,
                        "Attended classes cannot exceed total classes.",
                        "error"
                    );
                    return;
                }

                const origLabel = addAttendanceBtn ? addAttendanceBtn.textContent : "";
                if (addAttendanceBtn) {
                    addAttendanceBtn.disabled = true;
                    addAttendanceBtn.textContent = "Saving...";
                }

                try {
                    const created = await EC.apiRequest("/attendance", {
                        method: "POST",
                        body: {
                            subject: subject,
                            attended: attended,
                            total: total
                        }
                    });
                    state.attendance.push(created);
                    EC.showFeedback(
                        attendanceFeedback,
                        `Added attendance for ${created.subject} (${created.attended}/${created.total}).`,
                        "success"
                    );
                    addAttendanceForm.reset();
                    renderAll();
                } catch (error) {
                    EC.showFeedback(
                        attendanceFeedback,
                        error.message || "Failed to add attendance record.",
                        "error"
                    );
                } finally {
                    if (addAttendanceBtn) {
                        addAttendanceBtn.disabled = false;
                        addAttendanceBtn.textContent = origLabel;
                    }
                }
            });
        }

        /* ---------------- Search & Filter Listeners ---------------- */
        if (searchStudentsInput) {
            searchStudentsInput.addEventListener("input", renderStudents);
        }
        if (searchNotesInput) {
            searchNotesInput.addEventListener("input", renderNotes);
        }
        if (searchMarksInput) {
            searchMarksInput.addEventListener("input", renderMarks);
        }
        if (searchAssignmentsInput) {
            searchAssignmentsInput.addEventListener("input", renderAssignments);
        }
        if (filterAssignmentsSelect) {
            filterAssignmentsSelect.addEventListener("change", renderAssignments);
        }
        if (searchAttendanceInput) {
            searchAttendanceInput.addEventListener("input", renderAttendance);
        }

        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) {
                loadAllData();
            }
        });

        await loadAllData();
    });
})();
