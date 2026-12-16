package com.civictrack.controller;

import com.civictrack.document.AccountStatus;
import com.civictrack.document.User;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.UserRepository;
import com.civictrack.security.JwtAuthenticationFilter;
import com.civictrack.security.JwtService;
import com.civictrack.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    private final AuthService authService;
    private final JwtService jwtService;
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final CivicMapper mapper;

    public AuthController(
            AuthService authService,
            JwtService jwtService,
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            CivicMapper mapper
    ) {
        this.authService = authService;
        this.jwtService = jwtService;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @PostMapping("/register")
    public ResponseEntity<ApiResponse<UserDto>> register(
            @Valid @RequestBody RegisterRequest request
    ) {
        UserDto user = authService.registerResident(request);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Registration successful. Please sign in to continue.", user));
    }

    @PostMapping("/login")
    public ResponseEntity<ApiResponse<LoginChallengePayload>> login(
            @Valid @RequestBody LoginRequest request
    ) {
        LoginChallengePayload challenge = authService.initiateLogin(request);
        return ResponseEntity.ok(ApiResponse.ok("Verification code sent to your email.", challenge));
    }

    @PostMapping("/login/verify-otp")
    public ResponseEntity<ApiResponse<AuthPayload>> verifyLoginOtp(
            @Valid @RequestBody VerifyLoginOtpRequest request,
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        AuthPayload payload = authService.verifyLoginOtp(request);
        setSessionCookie(httpRequest, httpResponse, payload.token(), 24 * 60 * 60);
        return ResponseEntity.ok(ApiResponse.ok("Signed in successfully.", payload));
    }

    @PostMapping("/login/resend-otp")
    public ResponseEntity<ApiResponse<LoginChallengePayload>> resendLoginOtp(
            @Valid @RequestBody ResendLoginOtpRequest request
    ) {
        LoginChallengePayload challenge = authService.resendLoginOtp(request);
        return ResponseEntity.ok(ApiResponse.ok("A new verification code has been sent.", challenge));
    }

    @PostMapping("/forgot-password/request-otp")
    public ResponseEntity<ApiResponse<ForgotPasswordResponse>> requestPasswordResetOtp(
            @Valid @RequestBody ForgotPasswordRequest request
    ) {
        ForgotPasswordResponse response = authService.requestPasswordReset(request);
        return ResponseEntity.ok(ApiResponse.ok(response.message(), response));
    }

    @PostMapping("/forgot-password/verify-otp")
    public ResponseEntity<ApiResponse<VerifyResetOtpResponse>> verifyPasswordResetOtp(
            @Valid @RequestBody VerifyResetOtpRequest request
    ) {
        VerifyResetOtpResponse response = authService.verifyPasswordResetOtp(request);
        return ResponseEntity.ok(ApiResponse.ok("Code verified. Choose a new password.", response));
    }

    @PostMapping("/forgot-password/reset")
    public ResponseEntity<ApiResponse<Void>> resetPassword(
            @Valid @RequestBody ResetPasswordRequest request
    ) {
        authService.resetPassword(request);
        return ResponseEntity.ok(ApiResponse.ok("Password reset successful. Please sign in with your new password.", null));
    }

    @PostMapping("/logout")
    public ResponseEntity<ApiResponse<Void>> logout(
            HttpServletRequest httpRequest,
            HttpServletResponse httpResponse
    ) {
        setSessionCookie(httpRequest, httpResponse, "", 0);
        return ResponseEntity.ok(ApiResponse.ok("Signed out successfully.", null));
    }

    private void setSessionCookie(
            HttpServletRequest request,
            HttpServletResponse response,
            String token,
            int maxAgeSeconds
    ) {
        boolean isHttps = request.isSecure()
                || "https".equalsIgnoreCase(request.getHeader("X-Forwarded-Proto"));
        StringBuilder cookie = new StringBuilder()
                .append(JwtAuthenticationFilter.SESSION_COOKIE_NAME)
                .append("=")
                .append(token != null ? token : "")
                .append("; Path=/; Max-Age=")
                .append(maxAgeSeconds)
                .append("; HttpOnly");
        if (isHttps) {
            cookie.append("; Secure; SameSite=None; Partitioned");
        } else {
            cookie.append("; SameSite=Lax");
        }
        response.addHeader(HttpHeaders.SET_COOKIE, cookie.toString());
    }

    @GetMapping("/session")
    public ResponseEntity<ApiResponse<AuthPayload>> session(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null || currentUser.getAccountStatus() != AccountStatus.ACTIVE) {
            return ResponseEntity.ok(ApiResponse.ok(null));
        }
        String token = jwtService.generateToken(currentUser);
        return ResponseEntity.ok(ApiResponse.ok(new AuthPayload(token, mapper.toUserDto(currentUser))));
    }

    @GetMapping("/me")
    public ResponseEntity<ApiResponse<AuthPayload>> me(@AuthenticationPrincipal User currentUser) {
        if (currentUser == null || currentUser.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException("Authentication required.", HttpStatus.UNAUTHORIZED);
        }
        String token = jwtService.generateToken(currentUser);
        return ResponseEntity.ok(ApiResponse.ok(new AuthPayload(token, mapper.toUserDto(currentUser))));
    }

    @PutMapping("/profile")
    public ResponseEntity<ApiResponse<UserDto>> updateProfile(
            @AuthenticationPrincipal User currentUser,
            @RequestBody Map<String, String> body
    ) {
        String fullName = body.getOrDefault("fullName", "").trim();
        if (fullName.length() < 2 || fullName.length() > 80) {
            throw new BusinessRuleException("Full name must be between 2 and 80 characters.", HttpStatus.BAD_REQUEST);
        }
        String phone = body.getOrDefault("phone", currentUser.getPhone() != null ? currentUser.getPhone() : "").trim();
        String newPassword = body.getOrDefault("newPassword", "");
        String currentPassword = body.getOrDefault("currentPassword", "");

        if (!newPassword.isEmpty()) {
            if (newPassword.length() < 8) {
                throw new BusinessRuleException("New password must be at least 8 characters.", HttpStatus.BAD_REQUEST);
            }
            if (!passwordEncoder.matches(currentPassword, currentUser.getPassword())) {
                throw new BusinessRuleException("Current password is incorrect.", HttpStatus.BAD_REQUEST);
            }
            currentUser.setPassword(passwordEncoder.encode(newPassword));
        }

        currentUser.setFullName(fullName);
        currentUser.setPhone(phone);
        currentUser.setUpdatedAt(Instant.now());
        User saved = userRepository.save(currentUser);
        return ResponseEntity.ok(ApiResponse.ok("Profile updated successfully.", mapper.toUserDto(saved)));
    }
}
