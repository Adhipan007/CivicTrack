
package com.civictrack;

import com.civictrack.controller.AuthController;
import com.civictrack.controller.DashboardController;
import com.civictrack.controller.ReportController;
import com.civictrack.document.*;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.UnauthorizedAccessException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.*;
import com.civictrack.security.JwtService;
import com.civictrack.service.AuthService;
import com.civictrack.service.EmailService;
import com.civictrack.service.OtpService;
import com.civictrack.service.ReportService;
import com.civictrack.validation.FileValidationService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.lang.reflect.Method;
import java.time.Instant;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class CivicWorkflowSecurityTests {

    @Mock private ReportRepository reportRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private UserRepository userRepository;
    @Mock private CommentRepository commentRepository;
    @Mock private ActivityLogRepository activityLogRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private AppSettingsRepository settingsRepository;
    @Mock private FileValidationService fileValidationService;
    @Mock private PasswordEncoder passwordEncoder;
    @Mock private JwtService jwtService;
    @Mock private OtpService otpService;
    @Mock private EmailService emailService;

    private User buildUser(String id, String name, String email, Role role) {
        User u = new User();
        u.setId(id);
        u.setFullName(name);
        u.setEmail(email);
        u.setRole(role);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u.setCreatedAt(Instant.now());
        u.setUpdatedAt(Instant.now());
        return u;
    }

    private Report buildReport(String id, String ref, String residentId, String staffId, ReportStatus status) {
        Report r = new Report();
        r.setId(id);
        r.setReferenceNumber(ref);
        r.setTitle("Damaged crosswalk signal at Main St");
        r.setDescription("Pedestrian signal is dark at the intersection.");
        r.setCategoryId("cat-1");
        r.setLocation("Main St & 4th Ave");
        r.setResidentId(residentId);
        r.setAssignedStaffId(staffId);
        r.setPriority(ReportPriority.HIGH);
        r.setStatus(status);
        r.setCreatedAt(Instant.now());
        r.setUpdatedAt(Instant.now());
        return r;
    }

    @Test
    void onlyAdminCanAssignStaffInServiceAndControllerAnnotation() throws NoSuchMethodException {
        CivicMapper mapper = new CivicMapper(categoryRepository, userRepository, reportRepository);
        ReportService reportService = new ReportService(
                reportRepository, categoryRepository, userRepository,
                commentRepository, activityLogRepository, notificationRepository,
                settingsRepository, fileValidationService, mapper
        );

        User staffCaller = buildUser("staff-1", "Sarah Chen", "sarah@civictrack.gov", Role.STAFF);
        User adminCaller = buildUser("admin-1", "Claire Morales", "admin@civictrack.gov", Role.ADMIN);
        User assignee = buildUser("staff-2", "David Okafor", "david@civictrack.gov", Role.STAFF);
        Report report = buildReport("rep-1", "CT-2026-0001", "res-1", null, ReportStatus.OPEN);

        assertThrows(
                UnauthorizedAccessException.class,
                () -> reportService.assignStaff("rep-1", "staff-2", staffCaller)
        );
        verify(reportRepository, never()).save(any());

        when(reportRepository.findById("rep-1")).thenReturn(Optional.of(report));
        when(userRepository.findById("staff-2")).thenReturn(Optional.of(assignee));
        when(reportRepository.save(any(Report.class))).thenAnswer(inv -> inv.getArgument(0));

        ReportDto assigned = reportService.assignStaff("rep-1", "staff-2", adminCaller);
        assertEquals("staff-2", assigned.assignedStaffId());
        assertEquals(ReportStatus.ASSIGNED, assigned.status());

        Method assignMethod = ReportController.class.getMethod(
                "assign", String.class, AssignRequest.class, User.class
        );
        PreAuthorize preAuthorize = assignMethod.getAnnotation(PreAuthorize.class);
        assertNotNull(preAuthorize);
        assertEquals("hasRole('ADMIN')", preAuthorize.value());
    }

    @Test
    void staffDashboardAndAssignedQueueOnlyReturnCallerAssignedReports() {
        CivicMapper mapper = new CivicMapper(categoryRepository, userRepository, reportRepository);
        ReportService reportService = new ReportService(
                reportRepository, categoryRepository, userRepository,
                commentRepository, activityLogRepository, notificationRepository,
                settingsRepository, fileValidationService, mapper
        );
        DashboardController dashboardController = new DashboardController(
                reportRepository, userRepository, categoryRepository,
                activityLogRepository, notificationRepository, mapper
        );

        User staffA = buildUser("staff-a", "Sarah Chen", "sarah@civictrack.gov", Role.STAFF);
        User staffB = buildUser("staff-b", "David Okafor", "david@civictrack.gov", Role.STAFF);
        Report r1 = buildReport("rep-1", "CT-2026-0001", "res-1", "staff-a", ReportStatus.ASSIGNED);
        Report r2 = buildReport("rep-2", "CT-2026-0002", "res-1", "staff-b", ReportStatus.ASSIGNED);

        when(reportRepository.findAll()).thenReturn(List.of(r1, r2));
        when(reportRepository.findByAssignedStaffIdOrderByUpdatedAtDesc("staff-a")).thenReturn(List.of(r1));
        when(reportRepository.findByAssignedStaffIdOrderByUpdatedAtDesc("staff-b")).thenReturn(List.of(r2));
        when(activityLogRepository.findAllByOrderByCreatedAtDesc(PageRequest.of(0, 8)))
                .thenReturn(new PageImpl<>(List.of()));

        ResponseEntity<ApiResponse<Map<String, Object>>> dashA = dashboardController.staff(staffA);
        @SuppressWarnings("unchecked")
        List<ReportDto> dashAList = (List<ReportDto>) dashA.getBody().data().get("assignedToMeReports");
        assertEquals(1, dashAList.size());
        assertEquals("rep-1", dashAList.get(0).id());
        assertEquals(1L, dashA.getBody().data().get("assignedToMeCount"));

        PagedResponse<ReportDto> queueB = reportService.listAssignedReports(
                staffB, null, null, null, null, null, 0, 12, "updatedAt", "desc"
        );
        assertEquals(1, queueB.content().size());
        assertEquals("rep-2", queueB.content().get(0).id());
    }

    @Test
    void registrationCreatesResidentWithoutJwtTokenOrSessionCookie() {
        CivicMapper mapper = new CivicMapper(categoryRepository, userRepository, reportRepository);

        AuthService authService = new AuthService(
                userRepository,
                passwordEncoder,
                jwtService,
                mapper,
                otpService,
                emailService
        );

        AuthController authController = new AuthController(
                authService, jwtService, userRepository, passwordEncoder, mapper
        );

        when(userRepository.existsByEmailIgnoreCase("new.resident@example.com")).thenReturn(false);
        when(passwordEncoder.encode("Password123!")).thenReturn("hashed");
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId("res-new");
            return u;
        });

        ResponseEntity<ApiResponse<UserDto>> response = authController.register(
                new RegisterRequest("Jordan Taylor", "new.resident@example.com", "Password123!", "555-0101")
        );

        assertEquals(HttpStatus.CREATED, response.getStatusCode());
        assertNull(response.getHeaders().getFirst(HttpHeaders.SET_COOKIE));
        assertNotNull(response.getBody());
        assertNotNull(response.getBody().data());
        assertEquals(Role.RESIDENT, response.getBody().data().role());
        verify(jwtService, never()).generateToken(any());
    }
}
