package com.educonnect.backend;

import com.educonnect.backend.repository.AssignmentRepository;
import com.educonnect.backend.repository.AttendanceRepository;
import com.educonnect.backend.repository.MarkRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
class AcademicRecordsIntegrationTest {

    @Autowired
    private WebApplicationContext context;

    @Autowired
    private ObjectMapper objectMapper;

    @Autowired
    private MarkRepository markRepository;

    @Autowired
    private AssignmentRepository assignmentRepository;

    @Autowired
    private AttendanceRepository attendanceRepository;

    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        this.mockMvc = MockMvcBuilders.webAppContextSetup(context)
                .apply(springSecurity())
                .build();
    }

    private String login(String email, String password, String role) throws Exception {
        MvcResult result = mockMvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\",\"role\":\"" + role + "\"}"))
                .andExpect(status().isOk())
                .andReturn();
        JsonNode json = objectMapper.readTree(result.getResponse().getContentAsString());
        return json.get("token").asString();
    }

    @Test
    void marksCrudAndRoleEnforcementWork() throws Exception {
        assertThat(markRepository.count()).isGreaterThanOrEqualTo(4);

        String studentToken = login("aarav.sharma@educonnect.edu", "Student@123", "STUDENT");
        String adminToken = login("admin@educonnect.edu", "Admin@123", "ADMIN");

        mockMvc.perform(get("/api/marks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").isNumber());

        mockMvc.perform(post("/api/marks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"student\":\"Priya Nair\",\"subject\":\"Algorithms\",\"score\":88}"))
                .andExpect(status().isForbidden());

        MvcResult created = mockMvc.perform(post("/api/marks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"student\":\"Priya Nair\",\"subject\":\"Algorithms\",\"score\":88.54}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.student").value("Priya Nair"))
                .andExpect(jsonPath("$.score").value(88.5))
                .andReturn();

        Long markId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(get("/api/marks?q=Algorithms")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].subject").value("Algorithms"));

        mockMvc.perform(delete("/api/marks/" + markId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        assertThat(markRepository.existsById(markId)).isFalse();
    }

    @Test
    void assignmentsCrudAndStudentStatusToggleWork() throws Exception {
        assertThat(assignmentRepository.count()).isGreaterThanOrEqualTo(3);

        String studentToken = login("aarav.sharma@educonnect.edu", "Student@123", "STUDENT");
        String adminToken = login("admin@educonnect.edu", "Admin@123", "ADMIN");

        mockMvc.perform(post("/api/assignments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Lab 1\",\"subject\":\"OS\",\"deadline\":\"2026-12-20\"}"))
                .andExpect(status().isForbidden());

        MvcResult created = mockMvc.perform(post("/api/assignments")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"title\":\"Process Scheduling Lab\",\"subject\":\"Operating Systems\",\"deadline\":\"2026-12-20\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.status").value("Pending"))
                .andReturn();

        Long assignmentId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(patch("/api/assignments/" + assignmentId + "/status")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"status\":\"Submitted\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("Submitted"));

        mockMvc.perform(delete("/api/assignments/" + assignmentId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        assertThat(assignmentRepository.existsById(assignmentId)).isFalse();
    }

    @Test
    void attendanceCrudAndValidationWork() throws Exception {
        assertThat(attendanceRepository.count()).isGreaterThanOrEqualTo(5);

        String studentToken = login("aarav.sharma@educonnect.edu", "Student@123", "STUDENT");
        String adminToken = login("admin@educonnect.edu", "Admin@123", "ADMIN");

        String uniqueSubject = "Operating Systems " + System.currentTimeMillis();

        mockMvc.perform(post("/api/attendance")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"subject\":\"" + uniqueSubject + "\",\"attended\":10,\"total\":12}"))
                .andExpect(status().isForbidden());

        // Attended > total rejected
        mockMvc.perform(post("/api/attendance")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"subject\":\"" + uniqueSubject + "\",\"attended\":15,\"total\":12}"))
                .andExpect(status().isBadRequest());

        MvcResult created = mockMvc.perform(post("/api/attendance")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"subject\":\"" + uniqueSubject + "\",\"attended\":10,\"total\":12}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.attended").value(10))
                .andExpect(jsonPath("$.total").value(12))
                .andReturn();

        Long attendanceId = objectMapper.readTree(created.getResponse().getContentAsString()).get("id").asLong();

        mockMvc.perform(put("/api/attendance/" + attendanceId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"subject\":\"" + uniqueSubject + "\",\"attended\":11,\"total\":13}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.attended").value(11))
                .andExpect(jsonPath("$.total").value(13));

        mockMvc.perform(get("/api/attendance")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + studentToken))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.length()").isNumber());

        mockMvc.perform(delete("/api/attendance/" + attendanceId)
                        .header(HttpHeaders.AUTHORIZATION, "Bearer " + adminToken))
                .andExpect(status().isNoContent());
        assertThat(attendanceRepository.existsById(attendanceId)).isFalse();
    }
}
