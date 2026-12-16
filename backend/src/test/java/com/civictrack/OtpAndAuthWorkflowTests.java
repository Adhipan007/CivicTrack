package com.civictrack;

import com.civictrack.controller.AuthController;
import com.civictrack.controller.UserController;
import com.civictrack.document.*;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.*;
import com.civictrack.security.JwtService;
import com.civictrack.service.AuthService;
import com.civictrack.service.EmailService;
import com.civictrack.service.OtpService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.atomic.AtomicReference;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class OtpAndAuthWorkflowTests {

    @Mock private OtpRecordRepository otpRecordRepository;
    @Mock private UserRepository userRepository;
    @Mock private ReportRepository reportRepository;
    @Mock private NotificationRepository notificationRepository;
    @Mock private CategoryRepository categoryRepository;
    @Mock private EmailService emailService;
    @Mock private JwtService jwtService;
    @Mock private HttpServletRequest httpRequest;
    @Mock private HttpServletResponse httpResponse;

    private PasswordEncoder passwordEncoder;
    private MutableClock clock;
    private OtpService otpService;
    private AuthService authService;
    private CivicMapper mapper;
    private final List<OtpRecord> storedOtps = new ArrayList<>();

    static class MutableClock extends Clock {
        private Instant current;

        MutableClock(Instant initial) {
            this.current = initial;
        }

        void advanceSeconds(long seconds) {
            this.current = this.current.plusSeconds(seconds);
        }

        @Override
        public ZoneId getZone() {
            return ZoneId.of("UTC");
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return this;
        }

        @Override
        public Instant instant() {
            return current;
        }
    }

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(4);
        clock = new MutableClock(Instant.parse("2026-12-15T10:00:00Z"));
        otpService = new OtpService(otpRecordRepository, passwordEncoder, emailService, clock);
        mapper = new CivicMapper(categoryRepository, userRepository, reportRepository);
       authService = new AuthService(userRepository, passwordEncoder, jwtService, mapper, otpService, emailService);
        storedOtps.clear();

        lenient().when(otpRecordRepository.save(any(OtpRecord.class))).thenAnswer(inv -> {
            OtpRecord rec = inv.getArgument(0);
            if (rec.getId() == null) {
                rec.setId("otp-" + (storedOtps.size() + 1));
                storedOtps.add(rec);
            }
            return rec;
        });
        lenient().when(otpRecordRepository.saveAll(any())).thenAnswer(inv -> inv.getArgument(0));
        lenient().when(otpRecordRepository.findByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(anyString(), any()))
                .thenAnswer(inv -> {
                    String email = inv.getArgument(0);
                    OtpPurpose purpose = inv.getArgument(1);
                    return storedOtps.stream()
                            .filter(r -> r.getEmail().equalsIgnoreCase(email) && r.getPurpose() == purpose)
                            .sorted(Comparator.comparing(OtpRecord::getCreatedAt).reversed())
                            .toList();
                });
        lenient().when(otpRecordRepository.findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(anyString(), any()))
                .thenAnswer(inv -> {
                    String email = inv.getArgument(0);
                    OtpPurpose purpose = inv.getArgument(1);
                    return storedOtps.stream()
                            .filter(r -> r.getEmail().equalsIgnoreCase(email) && r.getPurpose() == purpose)
                            .max(Comparator.comparing(OtpRecord::getCreatedAt));
                });
        lenient().doAnswer(inv -> {
            String email = inv.getArgument(0);
            storedOtps.removeIf(r -> r.getEmail().equalsIgnoreCase(email));
            return null;
        }).when(otpRecordRepository).deleteByEmailIgnoreCase(anyString());
    }

    private User buildUser(String id, String name, String email, String rawPassword, Role role, AccountStatus status) {
        User u = new User();
        u.setId(id);
        u.setFullName(name);
        u.setEmail(email);
        u.setPassword(passwordEncoder.encode(rawPassword));
        u.setRole(role);
        u.setAccountStatus(status);
        u.setCreatedAt(clock.instant());
        u.setUpdatedAt(clock.instant());
        return u;
    }

    @Test
    void loginRequiresEmailOtpBeforeIssuingJwtOrCookieAndEnforcesSingleUse() {
        User staff = buildUser("staff-1", "Sarah Chen", "sarah@civictrack.gov", "StaffPass123!", Role.STAFF, AccountStatus.ACTIVE);
        when(userRepository.findByEmailIgnoreCase("sarah@civictrack.gov")).thenReturn(Optional.of(staff));
        when(jwtService.generateToken(staff)).thenReturn("jwt-staff-token");

        AuthController controller = new AuthController(authService, jwtService, userRepository, passwordEncoder, mapper);

        ResponseEntity<ApiResponse<LoginChallengePayload>> step1 = controller.login(
                new LoginRequest("sarah@civictrack.gov", "StaffPass123!")
        );
        assertEquals(HttpStatus.OK, step1.getStatusCode());
        assertTrue(step1.getBody().data().otpRequired());
        assertNotNull(step1.getBody().data().challengeToken());
        verify(jwtService, never()).generateToken(any());
        verify(httpResponse, never()).addHeader(eq(HttpHeaders.SET_COOKIE), anyString());

        ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendLoginOtpEmail(eq("sarah@civictrack.gov"), eq("Sarah Chen"), otpCaptor.capture());
        String sentOtp = otpCaptor.getValue();
        assertTrue(sentOtp.matches("\\d{6}"));

        OtpRecord saved = storedOtps.get(0);
        assertNotEquals(sentOtp, saved.getOtpHash());
        assertTrue(passwordEncoder.matches(sentOtp, saved.getOtpHash()));

        ResponseEntity<ApiResponse<AuthPayload>> step2 = controller.verifyLoginOtp(
                new VerifyLoginOtpRequest("sarah@civictrack.gov", step1.getBody().data().challengeToken(), sentOtp),
                httpRequest,
                httpResponse
        );
        assertEquals(HttpStatus.OK, step2.getStatusCode());
        assertEquals("jwt-staff-token", step2.getBody().data().token());
        assertEquals(Role.STAFF, step2.getBody().data().user().role());
        verify(httpResponse).addHeader(eq(HttpHeaders.SET_COOKIE), contains("civictrack_token=jwt-staff-token"));

        // Reusing the same OTP must fail
        assertThrows(BusinessRuleException.class, () -> authService.verifyLoginOtp(
                new VerifyLoginOtpRequest("sarah@civictrack.gov", step1.getBody().data().challengeToken(), sentOtp)
        ));
    }

   @Test
void loginOtpRejectsExpiredCodesAndLocksOutAfterFiveWrongAttempts() {
    User resident = buildUser("res-1", "Jordan Taylor", "jordan@example.com", "ResPass123!", Role.RESIDENT, AccountStatus.ACTIVE);
    when(userRepository.findByEmailIgnoreCase("jordan@example.com")).thenReturn(Optional.of(resident));

    LoginChallengePayload challenge = authService.initiateLogin(new LoginRequest("jordan@example.com", "ResPass123!"));

    // Resend within 60 seconds must be rejected
    BusinessRuleException tooSoon = assertThrows(BusinessRuleException.class, () -> authService.resendLoginOtp(
            new ResendLoginOtpRequest("jordan@example.com", challenge.challengeToken())
    ));
    assertEquals(HttpStatus.TOO_MANY_REQUESTS, tooSoon.getStatus());

    // Four incorrect OTP attempts return 401
    for (int i = 0; i < 4; i++) {
        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> authService.verifyLoginOtp(
                new VerifyLoginOtpRequest("jordan@example.com", challenge.challengeToken(), "000000")
        ));
        assertEquals(HttpStatus.UNAUTHORIZED, ex.getStatus());
    }

    // Fifth incorrect attempt locks the challenge
    BusinessRuleException lockout = assertThrows(BusinessRuleException.class, () -> authService.verifyLoginOtp(
            new VerifyLoginOtpRequest("jordan@example.com", challenge.challengeToken(), "000000")
    ));
    assertEquals(HttpStatus.TOO_MANY_REQUESTS, lockout.getStatus());

    // Start a fresh login challenge and test 5-minute expiry
    LoginChallengePayload second = authService.initiateLogin(new LoginRequest("jordan@example.com", "ResPass123!"));
    ArgumentCaptor<String> otpCaptor = ArgumentCaptor.forClass(String.class);
    verify(emailService, times(2)).sendLoginOtpEmail(eq("jordan@example.com"), eq("Jordan Taylor"), otpCaptor.capture());
    String latestOtp = otpCaptor.getAllValues().get(1);

    clock.advanceSeconds(301);
    BusinessRuleException expired = assertThrows(BusinessRuleException.class, () -> authService.verifyLoginOtp(
            new VerifyLoginOtpRequest("jordan@example.com", second.challengeToken(), latestOtp)
    ));
    assertEquals(HttpStatus.BAD_REQUEST, expired.getStatus());
}
    @Test
    void inactiveUserCannotReceiveOtpOrVerifyOtp() {
        User disabled = buildUser("res-2", "Inactive User", "inactive@example.com", "Pass1234!", Role.RESIDENT, AccountStatus.INACTIVE);
        when(userRepository.findByEmailIgnoreCase("inactive@example.com")).thenReturn(Optional.of(disabled));

        BusinessRuleException ex = assertThrows(BusinessRuleException.class, () -> authService.initiateLogin(
                new LoginRequest("inactive@example.com", "Pass1234!")
        ));
        assertEquals(HttpStatus.FORBIDDEN, ex.getStatus());
        verify(emailService, never()).sendLoginOtpEmail(anyString(), anyString(), anyString());
    }

    @Test
    void forgotPasswordFlowUpdatesPasswordInvalidatesOldPasswordAndAvoidsEnumeration() {
        AtomicReference<String> storedPasswordHash = new AtomicReference<>(passwordEncoder.encode("OldPass123!"));
        User resident = new User();
        resident.setId("res-9");
        resident.setFullName("Alex Rivera");
        resident.setEmail("alex@example.com");
        resident.setPassword(storedPasswordHash.get());
        resident.setRole(Role.RESIDENT);
        resident.setAccountStatus(AccountStatus.ACTIVE);

        when(userRepository.findByEmailIgnoreCase("alex@example.com")).thenReturn(Optional.of(resident));
        when(userRepository.findByEmailIgnoreCase("unknown@example.com")).thenReturn(Optional.empty());
        when(userRepository.findById("res-9")).thenReturn(Optional.of(resident));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> inv.getArgument(0));

        // Unknown email returns generic success response and sends no email
        ForgotPasswordResponse unknownResp = authService.requestPasswordReset(new ForgotPasswordRequest("unknown@example.com"));
        ForgotPasswordResponse knownResp = authService.requestPasswordReset(new ForgotPasswordRequest("alex@example.com"));
        assertEquals(unknownResp.message(), knownResp.message());

        ArgumentCaptor<String> resetOtpCaptor = ArgumentCaptor.forClass(String.class);
        verify(emailService, times(1)).sendPasswordResetOtpEmail(eq("alex@example.com"), eq("Alex Rivera"), resetOtpCaptor.capture());

        VerifyResetOtpResponse verifyResp = authService.verifyPasswordResetOtp(
                new VerifyResetOtpRequest("alex@example.com", resetOtpCaptor.getValue())
        );
        assertNotNull(verifyResp.resetToken());

        authService.resetPassword(new ResetPasswordRequest(
                "alex@example.com",
                verifyResp.resetToken(),
                "NewStrongPass123!",
                "NewStrongPass123!"
        ));

        assertTrue(passwordEncoder.matches("NewStrongPass123!", resident.getPassword()));
        assertFalse(passwordEncoder.matches("OldPass123!", resident.getPassword()));

        // Reset token cannot be reused
        assertThrows(BusinessRuleException.class, () -> authService.resetPassword(
                new ResetPasswordRequest("alex@example.com", verifyResp.resetToken(), "AnotherPass123!", "AnotherPass123!")
        ));

        // Old password no longer works
        assertThrows(BusinessRuleException.class, () -> authService.initiateLogin(
                new LoginRequest("alex@example.com", "OldPass123!")
        ));
    }

    @Test
    void permanentUserDeletionUnassignsOpenReportsClearsOtpsAndNotificationsAndAllowsNormalReregistration() {
        User admin = buildUser("admin-1", "Claire Morales", "admin@civictrack.gov", "AdminPass123!", Role.ADMIN, AccountStatus.ACTIVE);
        User staffTarget = buildUser("staff-9", "Target Staff", "target@civictrack.gov", "StaffPass123!", Role.STAFF, AccountStatus.ACTIVE);

        Report openAssigned = new Report();
        openAssigned.setId("rep-open");
        openAssigned.setAssignedStaffId("staff-9");
        openAssigned.setStatus(ReportStatus.ASSIGNED);

        Report resolvedAssigned = new Report();
        resolvedAssigned.setId("rep-resolved");
        resolvedAssigned.setAssignedStaffId("staff-9");
        resolvedAssigned.setStatus(ReportStatus.RESOLVED);

        when(userRepository.findById("admin-1")).thenReturn(Optional.of(admin));
        when(userRepository.findById("staff-9")).thenReturn(Optional.of(staffTarget));
        when(reportRepository.findByAssignedStaffId("staff-9")).thenReturn(List.of(openAssigned, resolvedAssigned));

        UserController userController = new UserController(
                userRepository, reportRepository, notificationRepository, otpService, passwordEncoder, mapper
        );

        // Self-deletion blocked
        BusinessRuleException selfDelete = assertThrows(BusinessRuleException.class, () -> userController.deleteUser("admin-1", admin));
        assertEquals(HttpStatus.BAD_REQUEST, selfDelete.getStatus());

        ResponseEntity<ApiResponse<Void>> deleted = userController.deleteUser("staff-9", admin);
        assertEquals(HttpStatus.OK, deleted.getStatusCode());
        assertNull(openAssigned.getAssignedStaffId());
        assertEquals(ReportStatus.OPEN, openAssigned.getStatus());
        assertEquals("staff-9", resolvedAssigned.getAssignedStaffId());
        verify(notificationRepository).deleteByUserId("staff-9");
        verify(otpRecordRepository).deleteByEmailIgnoreCase("target@civictrack.gov");
        verify(userRepository).deleteById("staff-9");

        // Re-registration with previously deleted email creates normal RESIDENT role
        when(userRepository.existsByEmailIgnoreCase("target@civictrack.gov")).thenReturn(false);
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User saved = inv.getArgument(0);
            saved.setId("res-rereg");
            return saved;
        });

        UserDto reregistered = authService.registerResident(
                new RegisterRequest("Target Rejoined", "target@civictrack.gov", "BrandNewPass1!", "555-0199")
        );
        assertEquals(Role.RESIDENT, reregistered.role());
    }
}
