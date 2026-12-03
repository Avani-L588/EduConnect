/* EduConnect - Student Dashboard Logic (Backend API Connected) */

(function () {
    "use strict";

    const EC = window.EduConnect;
    if (!EC) {
        console.error("EduConnect shared API module not loaded.");
        return;
    }

    document.addEventListener("DOMContentLoaded", async function () {
        EC.initDashboardNavigation();

        const authSession = await EC.requireAuth();
        if (!authSession) {
            return;
        }

        const state = {
            user: authSession.user,
            selectedStudentId: null,
            students: [],
            notes: [],
            marks: [],
            assignments: [],
            attendance: []
        };

        /* Overview stat elements */
        const statSubjects = document.getElementById("stat-subjects");
        const statAttendance = document.getElementById("stat-attendance");
        const statAverageMarks = document.getElementById("stat-average-marks");
        const statPendingAssignments = document.getElementById("stat-pending-assignments");

        /* Header & Profile elements */
        const welcomeHeading = document.getElementById("student-welcome-heading");
        const sessionLabel = document.getElementById("student-session-label");
        const profileSelect = document.getElementById("profile-student-select");
        const profileAvatar = document.getElementById("profile-avatar");
        const profileName = document.getElementById("profile-name");
        const profileEmail = document.getElementById("profile-email");
        const profileUsn = document.getElementById("profile-usn");
        const profileDepartment = document.getElementById("profile-department");
        const profileSemester = document.getElementById("profile-semester");

        /* Section containers */
        const attendanceList = document.getElementById("attendance-list");
        const attendanceBadge = document.getElementById("attendance-summary-badge");
        const subjectList = document.getElementById("subject-list");
        const subjectsCountBadge = document.getElementById("subjects-count-badge");
        const notesList = document.getElementById("notes-list");
        const studentNotesFeedback = document.getElementById("student-notes-feedback");
        const marksList = document.getElementById("marks-list");
        const assignmentsList = document.getElementById("assignments-list");
        const studentAssignmentsFeedback = document.getElementById("student-assignments-feedback");

        /* Search & Filter inputs */
        const searchNotesInput = document.getElementById("search-student-notes");
        const searchAssignmentsInput = document.getElementById("search-student-assignments");
        const filterAssignmentsSelect = document.getElementById("filter-student-assignments");

        function getInitials(name) {
            if (!name) return "ST";
            const parts = name.trim().split(/\s+/);
            if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
            return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
        }

        function computeGrade(score) {
            if (score >= 90) return "A+";
            if (score >= 80) return "A";
            if (score >= 70) return "B";
            if (score >= 60) return "C";
            if (score >= 40) return "D";
            return "F";
        }

        function getAllSubjects() {
            const seen = new Set();
            const result = [];

            function addSubject(name) {
                const clean = (name || "").trim();
                if (!clean) return;
                const key = clean.toLowerCase();
                if (!seen.has(key)) {
                    seen.add(key);
                    result.push(clean);
                }
            }

            EC.CORE_SUBJECTS.forEach(addSubject);
            state.attendance.forEach(function (item) { addSubject(item.subject); });
            state.notes.forEach(function (item) { addSubject(item.subject); });
            state.marks.forEach(function (item) { addSubject(item.subject); });
            state.assignments.forEach(function (item) { addSubject(item.subject); });

            return result;
        }

        function resolveActiveProfile() {
            const students = state.students;
            if (state.selectedStudentId !== null) {
                const chosen = students.find(function (s) {
                    return String(s.id) === String(state.selectedStudentId);
                });
                if (chosen) {
                    return chosen;
                }
            }

            if (state.user && state.user.email) {
                const matched = students.find(function (s) {
                    return s.email.toLowerCase() === state.user.email.toLowerCase();
                });
                if (matched) {
                    state.selectedStudentId = matched.id;
                    return matched;
                }
            }

            if (students.length > 0) {
                state.selectedStudentId = students[0].id;
                return students[0];
            }

            return {
                name: (state.user && state.user.name) || "Student",
                email: (state.user && state.user.email) || "-",
                usn: "N/A",
                department: "Computer Science & Engineering",
                semester: "5th Semester"
            };
        }

        /* ---------------- Render Profile & Switcher ---------------- */
        function renderProfile() {
            const students = state.students;
            const activeProfile = resolveActiveProfile();

            if (profileSelect) {
                profileSelect.textContent = "";

                if (students.length === 0) {
                    const opt = document.createElement("option");
                    opt.value = "";
                    opt.textContent = activeProfile.name || "Student Profile";
                    profileSelect.appendChild(opt);
                } else {
                    students.forEach(function (student) {
                        const opt = document.createElement("option");
                        opt.value = String(student.id);
                        opt.textContent = `${student.name} (${student.usn || student.email})`;
                        profileSelect.appendChild(opt);
                    });
                    if (activeProfile && activeProfile.id !== undefined) {
                        profileSelect.value = String(activeProfile.id);
                    }
                }
            }

            if (welcomeHeading) {
                welcomeHeading.textContent = `Welcome, ${activeProfile.name}!`;
            }
            if (sessionLabel) {
                sessionLabel.textContent = activeProfile.usn && activeProfile.usn !== "N/A"
                    ? activeProfile.usn
                    : activeProfile.name;
            }
            if (profileAvatar) {
                profileAvatar.textContent = getInitials(activeProfile.name);
            }
            if (profileName) profileName.textContent = activeProfile.name || "-";
            if (profileEmail) profileEmail.textContent = activeProfile.email || "-";
            if (profileUsn) profileUsn.textContent = activeProfile.usn || "-";
            if (profileDepartment) {
                profileDepartment.textContent =
                    activeProfile.department || "Computer Science & Engineering";
            }
            if (profileSemester) {
                profileSemester.textContent = activeProfile.semester || "5th Semester";
            }
        }

        /* ---------------- Render Attendance ---------------- */
        function renderAttendance() {
            const attendance = state.attendance;
            attendanceList.textContent = "";

            if (attendance.length === 0) {
                attendanceList.appendChild(EC.createEmptyState("No attendance records available."));
                if (statAttendance) statAttendance.textContent = "0%";
                if (attendanceBadge) attendanceBadge.textContent = "Overall: 0%";
                return;
            }

            let totalAttended = 0;
            let totalClasses = 0;

            attendance.forEach(function (record) {
                const attended = Number(record.attended) || 0;
                const total = Number(record.total) || 0;
                totalAttended += attended;
                totalClasses += total;

                const pct = total > 0 ? Math.round((attended / total) * 100) : 0;
                const isLow = pct < 75;

                const item = document.createElement("div");
                item.className = "attendance-item";

                const topRow = document.createElement("div");
                topRow.className = "attendance-header";

                const subjectSpan = document.createElement("strong");
                subjectSpan.textContent = record.subject;

                const metaSpan = document.createElement("span");
                metaSpan.className = "attendance-meta";
                metaSpan.textContent = `${attended}/${total} classes (${pct}%)`;

                topRow.appendChild(subjectSpan);
                topRow.appendChild(metaSpan);

                const track = document.createElement("div");
                track.className = "progress-track";
                track.setAttribute("role", "progressbar");
                track.setAttribute("aria-valuenow", String(pct));
                track.setAttribute("aria-valuemin", "0");
                track.setAttribute("aria-valuemax", "100");
                track.setAttribute("aria-label", `${record.subject} attendance ${pct}%`);

                const fill = document.createElement("div");
                fill.className = "progress-fill " + (isLow ? "progress-low" : "progress-good");
                fill.style.width = `${Math.min(100, Math.max(0, pct))}%`;
                track.appendChild(fill);

                item.appendChild(topRow);
                item.appendChild(track);

                if (isLow) {
                    const note = document.createElement("small");
                    note.className = "attendance-warning";
                    note.textContent = "Below 75% attendance threshold";
                    item.appendChild(note);
                }

                attendanceList.appendChild(item);
            });

            const overallPct = totalClasses > 0 ? Math.round((totalAttended / totalClasses) * 100) : 0;
            if (statAttendance) statAttendance.textContent = `${overallPct}%`;
            if (attendanceBadge) attendanceBadge.textContent = `Overall: ${overallPct}%`;
        }

        /* ---------------- Render Subjects ---------------- */
        function renderSubjects() {
            const subjects = getAllSubjects();
            subjectList.textContent = "";

            if (statSubjects) statSubjects.textContent = String(subjects.length);
            if (subjectsCountBadge) subjectsCountBadge.textContent = `${subjects.length} Subjects`;

            if (subjects.length === 0) {
                subjectList.appendChild(EC.createEmptyState("No subjects listed yet."));
                return;
            }

            const ul = document.createElement("ul");
            ul.className = "subject-list";

            subjects.forEach(function (subject, index) {
                const li = document.createElement("li");
                li.className = "subject-item";

                const code = document.createElement("span");
                code.className = "subject-code";
                code.textContent = `SUB-${String(index + 1).padStart(2, "0")}`;

                const name = document.createElement("span");
                name.className = "subject-name";
                name.textContent = subject;

                li.appendChild(code);
                li.appendChild(name);
                ul.appendChild(li);
            });

            subjectList.appendChild(ul);
        }

        /* ---------------- Render Notes ---------------- */
        function renderNotes() {
            const notes = state.notes;
            const query = searchNotesInput ? searchNotesInput.value.trim().toLowerCase() : "";

            const filtered = notes.filter(function (note) {
                if (!query) return true;
                return note.subject.toLowerCase().includes(query);
            });

            notesList.textContent = "";

            if (notes.length === 0) {
                notesList.appendChild(EC.createEmptyState("No study notes available yet."));
                return;
            }
            if (filtered.length === 0) {
                notesList.appendChild(EC.createEmptyState("No notes found for that subject."));
                return;
            }

            filtered.forEach(function (note) {
                const row = document.createElement("div");
                row.className = "resource-row";

                const info = document.createElement("div");
                info.className = "resource-info";

                const title = document.createElement("strong");
                title.textContent = note.subject;

                const sub = document.createElement("span");
                sub.className = "resource-meta";
                sub.textContent = note.uploadedAt
                    ? `${note.fileName} • ${EC.formatDate(note.uploadedAt)}`
                    : note.fileName;

                info.appendChild(title);
                info.appendChild(sub);

                const actionWrap = document.createElement("div");
                if (note.downloadable) {
                    const viewBtn = document.createElement("button");
                    viewBtn.type = "button";
                    viewBtn.className = "btn btn-secondary btn-xs";
                    viewBtn.textContent = "View Notes";
                    viewBtn.addEventListener("click", async function () {
                        EC.clearFeedback(studentNotesFeedback);
                        viewBtn.disabled = true;
                        viewBtn.textContent = "Loading...";
                        try {
                            await EC.downloadProtectedFile(`/notes/${note.id}/download`, note.fileName);
                        } catch (error) {
                            EC.showFeedback(
                                studentNotesFeedback,
                                error.message || `Could not download "${note.fileName}".`,
                                "error"
                            );
                        } finally {
                            viewBtn.disabled = false;
                            viewBtn.textContent = "View Notes";
                        }
                    });
                    actionWrap.appendChild(viewBtn);
                } else {
                    const infoBtn = document.createElement("button");
                    infoBtn.type = "button";
                    infoBtn.className = "btn btn-secondary btn-xs";
                    infoBtn.textContent = "File Info";
                    infoBtn.addEventListener("click", function () {
                        EC.showFeedback(
                            studentNotesFeedback,
                            `"${note.fileName}" is a placeholder entry with 0 bytes on disk. Ask an Admin to upload a PDF file for ${note.subject}.`,
                            "info"
                        );
                    });
                    actionWrap.appendChild(infoBtn);
                }

                row.appendChild(info);
                row.appendChild(actionWrap);
                notesList.appendChild(row);
            });
        }

        /* ---------------- Render Marks ---------------- */
        function renderMarks() {
            const marks = state.marks;
            marksList.textContent = "";

            if (marks.length === 0) {
                marksList.appendChild(EC.createEmptyState("No marks published yet."));
                if (statAverageMarks) statAverageMarks.textContent = "0%";
                return;
            }

            const totalScore = marks.reduce(function (sum, item) {
                return sum + (Number(item.score) || 0);
            }, 0);
            const average = Math.round(totalScore / marks.length);
            if (statAverageMarks) statAverageMarks.textContent = `${average}%`;

            const wrapper = document.createElement("div");
            wrapper.className = "table-responsive";

            const table = document.createElement("table");
            table.className = "data-table";

            const thead = document.createElement("thead");
            const headerRow = document.createElement("tr");
            ["Student", "Subject", "Score", "Grade"].forEach(function (col) {
                const th = document.createElement("th");
                th.scope = "col";
                th.textContent = col;
                headerRow.appendChild(th);
            });
            thead.appendChild(headerRow);
            table.appendChild(thead);

            const tbody = document.createElement("tbody");

            marks.forEach(function (mark) {
                const tr = document.createElement("tr");

                const tdStudent = document.createElement("td");
                tdStudent.textContent = mark.student || "Student";

                const tdSubject = document.createElement("td");
                tdSubject.textContent = mark.subject;

                const tdScore = document.createElement("td");
                const pill = document.createElement("span");
                pill.className = "score-pill";
                pill.textContent = `${mark.score}/100`;
                tdScore.appendChild(pill);

                const tdGrade = document.createElement("td");
                const gradeBadge = document.createElement("span");
                const grade = computeGrade(Number(mark.score));
                gradeBadge.className =
                    "status-badge " + (Number(mark.score) >= 40 ? "status-submitted" : "status-pending");
                gradeBadge.textContent = grade;
                tdGrade.appendChild(gradeBadge);

                tr.appendChild(tdStudent);
                tr.appendChild(tdSubject);
                tr.appendChild(tdScore);
                tr.appendChild(tdGrade);
                tbody.appendChild(tr);
            });

            table.appendChild(tbody);
            wrapper.appendChild(table);
            marksList.appendChild(wrapper);
        }

        /* ---------------- Render Assignments ---------------- */
        function renderAssignments() {
            const assignments = state.assignments;
            const query = searchAssignmentsInput
                ? searchAssignmentsInput.value.trim().toLowerCase()
                : "";
            const statusFilter = filterAssignmentsSelect ? filterAssignmentsSelect.value : "All";

            const pendingCount = assignments.filter(function (a) {
                return a.status === "Pending";
            }).length;
            if (statPendingAssignments) {
                statPendingAssignments.textContent = String(pendingCount);
            }

            const filtered = assignments.filter(function (assignment) {
                const matchesQuery =
                    !query ||
                    assignment.title.toLowerCase().includes(query) ||
                    assignment.subject.toLowerCase().includes(query);
                const matchesStatus = statusFilter === "All" || assignment.status === statusFilter;
                return matchesQuery && matchesStatus;
            });

            assignmentsList.textContent = "";

            if (assignments.length === 0) {
                assignmentsList.appendChild(EC.createEmptyState("No assignments posted yet."));
                return;
            }
            if (filtered.length === 0) {
                assignmentsList.appendChild(
                    EC.createEmptyState("No assignments match your search or status filter.")
                );
                return;
            }

            const wrapper = document.createElement("div");
            wrapper.className = "table-responsive";

            const table = document.createElement("table");
            table.className = "data-table";

            const thead = document.createElement("thead");
            const headerRow = document.createElement("tr");
            ["Title", "Subject", "Deadline", "Status", "Action"].forEach(function (col) {
                const th = document.createElement("th");
                th.scope = "col";
                th.textContent = col;
                headerRow.appendChild(th);
            });
            thead.appendChild(headerRow);
            table.appendChild(thead);

            const tbody = document.createElement("tbody");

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
                const toggleBtn = document.createElement("button");
                toggleBtn.type = "button";
                toggleBtn.className = "btn btn-secondary btn-xs";
                toggleBtn.textContent =
                    assignment.status === "Submitted" ? "Mark Pending" : "Mark Submitted";

                toggleBtn.addEventListener("click", async function () {
                    const nextStatus = assignment.status === "Submitted" ? "Pending" : "Submitted";
                    toggleBtn.disabled = true;
                    toggleBtn.textContent = "Saving...";
                    try {
                        const updatedItem = await EC.apiRequest(`/assignments/${assignment.id}/status`, {
                            method: "PATCH",
                            body: { status: nextStatus }
                        });
                        state.assignments = state.assignments.map(function (item) {
                            return item.id === updatedItem.id ? updatedItem : item;
                        });
                        EC.showFeedback(
                            studentAssignmentsFeedback,
                            `Marked "${updatedItem.title}" as ${updatedItem.status}.`,
                            "success"
                        );
                        renderAssignments();
                    } catch (error) {
                        EC.showFeedback(
                            studentAssignmentsFeedback,
                            error.message || "Failed to update assignment status.",
                            "error"
                        );
                        toggleBtn.disabled = false;
                        toggleBtn.textContent =
                            assignment.status === "Submitted" ? "Mark Pending" : "Mark Submitted";
                    }
                });

                tdAction.appendChild(toggleBtn);

                tr.appendChild(tdTitle);
                tr.appendChild(tdSubject);
                tr.appendChild(tdDeadline);
                tr.appendChild(tdStatus);
                tr.appendChild(tdAction);
                tbody.appendChild(tr);
            });

            table.appendChild(tbody);
            wrapper.appendChild(table);
            assignmentsList.appendChild(wrapper);
        }

        function renderAll() {
            renderProfile();
            renderAttendance();
            renderSubjects();
            renderNotes();
            renderMarks();
            renderAssignments();
        }

        async function loadDashboardData() {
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
                    studentAssignmentsFeedback,
                    error.message || "Unable to load academic records from the backend.",
                    "error"
                );
            }
        }

        /* Profile Switcher Listener */
        if (profileSelect) {
            profileSelect.addEventListener("change", function () {
                state.selectedStudentId = profileSelect.value || null;
                renderProfile();
            });
        }

        /* Search & Filter Listeners */
        if (searchNotesInput) {
            searchNotesInput.addEventListener("input", renderNotes);
        }
        if (searchAssignmentsInput) {
            searchAssignmentsInput.addEventListener("input", renderAssignments);
        }
        if (filterAssignmentsSelect) {
            filterAssignmentsSelect.addEventListener("change", renderAssignments);
        }

        /* Refresh from backend when tab becomes active again */
        document.addEventListener("visibilitychange", function () {
            if (!document.hidden) {
                loadDashboardData();
            }
        });

        await loadDashboardData();
    });
})();
