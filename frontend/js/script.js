/* EduConnect - Shared API Client, Auth Session Manager, Helpers, and Login Handler */

(function () {
    "use strict";

    const API_BASE_URL =
        window.location.protocol.startsWith("http") && window.location.port === "8080"
            ? `${window.location.origin}/api`
            : "http://localhost:8080/api";

    const AUTH_STORAGE_KEY = "educonnect_auth_session";
    const LEGACY_KEYS = [
        "educonnect_students",
        "educonnect_notes",
        "educonnect_marks",
        "educonnect_assignments",
        "educonnect_attendance",
        "educonnect_student_profile",
        "educonnect_demo_session"
    ];

    const CORE_SUBJECTS = [
        "Data Structures",
        "Java Programming",
        "Database Management",
        "Computer Networks",
        "Mathematics"
    ];

    function getAuthSession() {
        try {
            const raw = localStorage.getItem(AUTH_STORAGE_KEY);
            if (!raw) {
                return null;
            }
            const parsed = JSON.parse(raw);
            if (!parsed || typeof parsed.token !== "string" || !parsed.user) {
                return null;
            }
            return parsed;
        } catch (error) {
            console.error("Failed to read auth session:", error);
            return null;
        }
    }

    function saveAuthSession(loginResponse) {
        if (!loginResponse || !loginResponse.token) {
            return false;
        }
        const sessionPayload = {
            token: loginResponse.token,
            user: {
                id: loginResponse.id,
                name: loginResponse.name,
                email: loginResponse.email,
                role: loginResponse.role
            }
        };
        try {
            localStorage.setItem(AUTH_STORAGE_KEY, JSON.stringify(sessionPayload));
            return true;
        } catch (error) {
            console.error("Failed to save auth session:", error);
            return false;
        }
    }

    function clearAuthSession() {
        try {
            localStorage.removeItem(AUTH_STORAGE_KEY);
            LEGACY_KEYS.forEach(function (key) {
                localStorage.removeItem(key);
            });
        } catch (error) {
            console.error("Failed to clear auth session:", error);
        }
    }

    async function extractErrorMessage(response) {
        const fallback = `Request failed (${response.status})`;
        try {
            const contentType = response.headers.get("content-type") || "";
            if (contentType.includes("application/json")) {
                const data = await response.json();
                if (data && data.message) {
                    return data.message;
                }
            } else {
                const text = await response.text();
                if (text && text.trim()) {
                    return text.trim();
                }
            }
        } catch (ignored) {
            // Use fallback message if body cannot be parsed.
        }
        return fallback;
    }

    async function apiRequest(path, options) {
        const opts = options ? Object.assign({}, options) : {};
        const headers = Object.assign({ Accept: "application/json" }, opts.headers || {});
        const session = getAuthSession();

        if (!opts.skipAuth && session && session.token) {
            headers.Authorization = `Bearer ${session.token}`;
        }

        let body = opts.body;
        const isFormData = typeof FormData !== "undefined" && body instanceof FormData;
        if (body !== undefined && body !== null && !isFormData && typeof body !== "string") {
            headers["Content-Type"] = "application/json";
            body = JSON.stringify(body);
        }

        let response;
        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method: opts.method || "GET",
                headers: headers,
                body: body
            });
        } catch (networkError) {
            throw new Error("Cannot reach EduConnect backend at http://localhost:8080. Please ensure the server is running.");
        }

        if (!response.ok) {
            const message = await extractErrorMessage(response);
            if (response.status === 401 && !opts.skipAuthRedirect) {
                clearAuthSession();
                if (!window.location.pathname.endsWith("index.html") && window.location.pathname !== "/") {
                    window.location.href = "index.html";
                }
            }
            const err = new Error(message);
            err.status = response.status;
            throw err;
        }

        if (response.status === 204) {
            return null;
        }

        const contentType = response.headers.get("content-type") || "";
        if (contentType.includes("application/json")) {
            return response.json();
        }
        return response.text();
    }

    async function downloadProtectedFile(path, fallbackFilename) {
        const session = getAuthSession();
        if (!session || !session.token) {
            clearAuthSession();
            window.location.href = "index.html";
            throw new Error("Authentication required.");
        }

        let response;
        try {
            response = await fetch(`${API_BASE_URL}${path}`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${session.token}`
                }
            });
        } catch (networkError) {
            throw new Error("Cannot reach EduConnect backend to load PDF file.");
        }

        if (!response.ok) {
            const message = await extractErrorMessage(response);
            if (response.status === 401) {
                clearAuthSession();
                window.location.href = "index.html";
            }
            throw new Error(message);
        }

        const blob = await response.blob();
        const blobUrl = URL.createObjectURL(blob);
        const opened = window.open(blobUrl, "_blank", "noopener,noreferrer");
        if (!opened) {
            const anchor = document.createElement("a");
            anchor.href = blobUrl;
            anchor.download = fallbackFilename || "notes.pdf";
            document.body.appendChild(anchor);
            anchor.click();
            anchor.remove();
        }
        window.setTimeout(function () {
            URL.revokeObjectURL(blobUrl);
        }, 60000);
    }

    async function requireAuth(requiredRole) {
        const session = getAuthSession();
        if (!session || !session.token) {
            window.location.href = "index.html";
            return null;
        }

        try {
            const currentUser = await apiRequest("/auth/me", { skipAuthRedirect: true });
            if (!currentUser || !currentUser.role) {
                clearAuthSession();
                window.location.href = "index.html";
                return null;
            }
            if (requiredRole && currentUser.role !== requiredRole) {
                if (currentUser.role === "STUDENT") {
                    window.location.href = "student-dashboard.html";
                } else {
                    window.location.href = "admin-dashboard.html";
                }
                return null;
            }
            localStorage.setItem(
                AUTH_STORAGE_KEY,
                JSON.stringify({ token: session.token, user: currentUser })
            );
            return { token: session.token, user: currentUser };
        } catch (error) {
            clearAuthSession();
            window.location.href = "index.html";
            return null;
        }
    }

    function isValidEmail(email) {
        return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
    }

    function formatDate(dateStr) {
        if (!dateStr) {
            return "No deadline";
        }
        const parsed = new Date(dateStr + "T00:00:00");
        if (Number.isNaN(parsed.getTime())) {
            return dateStr;
        }
        return parsed.toLocaleDateString("en-GB", {
            day: "2-digit",
            month: "short",
            year: "numeric"
        });
    }

    function showFeedback(element, message, type) {
        if (!element) {
            return;
        }
        element.textContent = message;
        element.className = `feedback-banner feedback-${type || "info"}`;
        element.hidden = false;
    }

    function clearFeedback(element) {
        if (!element) {
            return;
        }
        element.textContent = "";
        element.className = "feedback-banner";
        element.hidden = true;
    }

    function createEmptyState(message) {
        const empty = document.createElement("p");
        empty.className = "empty-state";
        empty.textContent = message;
        return empty;
    }

    function initDashboardNavigation() {
        const menuToggle = document.getElementById("menu-toggle");
        const sidebar = document.getElementById("dashboard-sidebar");
        const navLinks = document.querySelectorAll(".sidebar-link");

        if (menuToggle && sidebar) {
            menuToggle.addEventListener("click", function () {
                const isOpen = sidebar.classList.toggle("is-open");
                menuToggle.setAttribute("aria-expanded", String(isOpen));
            });
        }

        navLinks.forEach(function (link) {
            link.addEventListener("click", function () {
                navLinks.forEach(function (item) {
                    item.classList.remove("is-active");
                });
                link.classList.add("is-active");
                if (sidebar && sidebar.classList.contains("is-open")) {
                    sidebar.classList.remove("is-open");
                    if (menuToggle) {
                        menuToggle.setAttribute("aria-expanded", "false");
                    }
                }
            });
        });

        const logoutButtons = document.querySelectorAll("[data-action='logout']");
        logoutButtons.forEach(function (btn) {
            btn.addEventListener("click", function () {
                clearAuthSession();
                window.location.href = "index.html";
            });
        });
    }

    window.EduConnect = {
        API_BASE_URL: API_BASE_URL,
        CORE_SUBJECTS: CORE_SUBJECTS,
        getAuthSession: getAuthSession,
        saveAuthSession: saveAuthSession,
        clearAuthSession: clearAuthSession,
        apiRequest: apiRequest,
        downloadProtectedFile: downloadProtectedFile,
        requireAuth: requireAuth,
        isValidEmail: isValidEmail,
        formatDate: formatDate,
        showFeedback: showFeedback,
        clearFeedback: clearFeedback,
        createEmptyState: createEmptyState,
        initDashboardNavigation: initDashboardNavigation
    };

    /* Login page initialization (only runs on index.html) */
    document.addEventListener("DOMContentLoaded", function () {
        const studentEmail = document.getElementById("student-email");
        const studentPassword = document.getElementById("student-password");
        const studentLoginBtn = document.getElementById("student-login-btn");
        const studentFeedback = document.getElementById("student-login-feedback");

        const adminEmail = document.getElementById("admin-email");
        const adminPassword = document.getElementById("admin-password");
        const adminLoginBtn = document.getElementById("admin-login-btn");
        const adminFeedback = document.getElementById("admin-login-feedback");

        const jsOutput = document.getElementById("js-output");
        if (jsOutput) {
            jsOutput.textContent = "Connecting to EduConnect backend...";
            apiRequest("/health", { skipAuth: true, skipAuthRedirect: true })
                .then(function () {
                    jsOutput.textContent =
                        "Connected to EduConnect API (MySQL ready). Student: aarav.sharma@educonnect.edu / Student@123 | Admin: admin@educonnect.edu / Admin@123";
                })
                .catch(function () {
                    jsOutput.textContent = "Backend server offline at http://localhost:8080. Start Spring Boot backend to sign in.";
                });
        }

        async function submitLogin(options) {
            const email = options.emailInput ? options.emailInput.value.trim() : "";
            const password = options.passwordInput ? options.passwordInput.value : "";

            if (email === "" || password.trim() === "") {
                showFeedback(options.feedbackEl, options.emptyMessage, "error");
                return;
            }
            if (!isValidEmail(email)) {
                showFeedback(options.feedbackEl, options.invalidEmailMessage, "error");
                return;
            }

            clearFeedback(options.feedbackEl);
            const originalLabel = options.buttonEl ? options.buttonEl.textContent : "";
            if (options.buttonEl) {
                options.buttonEl.disabled = true;
                options.buttonEl.textContent = "Signing in...";
            }

            try {
                const loginData = await apiRequest("/auth/login", {
                    method: "POST",
                    skipAuth: true,
                    skipAuthRedirect: true,
                    body: {
                        email: email,
                        password: password,
                        role: options.role
                    }
                });
                saveAuthSession(loginData);
                window.location.href = options.redirectTo;
            } catch (error) {
                showFeedback(
                    options.feedbackEl,
                    error.message || "Invalid email or password.",
                    "error"
                );
            } finally {
                if (options.buttonEl) {
                    options.buttonEl.disabled = false;
                    options.buttonEl.textContent = originalLabel;
                }
            }
        }

        if (studentLoginBtn) {
            const studentForm = studentLoginBtn.closest("form");
            const runStudentLogin = function () {
                submitLogin({
                    emailInput: studentEmail,
                    passwordInput: studentPassword,
                    buttonEl: studentLoginBtn,
                    feedbackEl: studentFeedback,
                    role: "STUDENT",
                    redirectTo: "student-dashboard.html",
                    emptyMessage: "Please fill in both email and password.",
                    invalidEmailMessage: "Please enter a valid email address."
                });
            };
            if (studentForm) {
                studentForm.addEventListener("submit", function (event) {
                    event.preventDefault();
                    runStudentLogin();
                });
            } else {
                studentLoginBtn.addEventListener("click", runStudentLogin);
            }
        }

        if (adminLoginBtn) {
            const adminForm = adminLoginBtn.closest("form");
            const runAdminLogin = function () {
                submitLogin({
                    emailInput: adminEmail,
                    passwordInput: adminPassword,
                    buttonEl: adminLoginBtn,
                    feedbackEl: adminFeedback,
                    role: "ADMIN",
                    redirectTo: "admin-dashboard.html",
                    emptyMessage: "Please fill in both admin email and password.",
                    invalidEmailMessage: "Please enter a valid admin email address."
                });
            };
            if (adminForm) {
                adminForm.addEventListener("submit", function (event) {
                    event.preventDefault();
                    runAdminLogin();
                });
            } else {
                adminLoginBtn.addEventListener("click", runAdminLogin);
            }
        }
    });
})();
