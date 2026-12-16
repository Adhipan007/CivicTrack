
package com.civictrack.service;

import com.civictrack.document.AccountStatus;
import com.civictrack.document.Role;
import com.civictrack.document.User;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.UserRepository;
import com.civictrack.security.JwtService;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.Optional;

@Service
public class AuthService {

    private final UserRepository userRepository;
    private final EmailService emailService;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final CivicMapper mapper;
    private final OtpService otpService;

    public AuthService(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            JwtService jwtService,
            CivicMapper mapper,
            OtpService otpService,
            EmailService emailService
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.jwtService = jwtService;
        this.mapper = mapper;
        this.otpService = otpService;
        this.emailService = emailService;
    }

    public UserDto registerResident(RegisterRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new BusinessRuleException(
                    "Email is already registered.",
                    HttpStatus.CONFLICT
            );
        }

        Instant now = Instant.now();
        User user = new User();
        user.setFullName(req.fullName().trim());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPassword(passwordEncoder.encode(req.password()));
        user.setPhone(req.phone() != null ? req.phone().trim() : "");
        user.setRole(Role.RESIDENT);
        user.setAccountStatus(AccountStatus.ACTIVE);
        user.setCreatedAt(now);
        user.setUpdatedAt(now);

        User saved = userRepository.save(user);
        return mapper.toUserDto(saved);
    }

    public LoginChallengePayload initiateLogin(LoginRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BusinessRuleException(
                        "Invalid email or password.",
                        HttpStatus.UNAUTHORIZED
                ));

        if (!passwordEncoder.matches(req.password(), user.getPassword())) {
            throw new BusinessRuleException(
                    "Invalid email or password.",
                    HttpStatus.UNAUTHORIZED
            );
        }

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException(
                    "Account is deactivated. Contact your administrator.",
                    HttpStatus.FORBIDDEN
            );
        }

        return otpService.issueLoginOtp(user);
    }

    public AuthPayload verifyLoginOtp(VerifyLoginOtpRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BusinessRuleException(
                        "Verification session is invalid or expired. Please sign in again.",
                        HttpStatus.UNAUTHORIZED
                ));

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException(
                    "Account is deactivated. Contact your administrator.",
                    HttpStatus.FORBIDDEN
            );
        }

        otpService.verifyLoginOtp(user, req.challengeToken(), req.otp());
        return new AuthPayload(jwtService.generateToken(user), mapper.toUserDto(user));
    }

    public LoginChallengePayload resendLoginOtp(ResendLoginOtpRequest req) {
        User user = userRepository.findByEmailIgnoreCase(req.email().trim())
                .orElseThrow(() -> new BusinessRuleException(
                        "Login verification session is invalid or expired. Please sign in again.",
                        HttpStatus.BAD_REQUEST
                ));

        if (user.getAccountStatus() != AccountStatus.ACTIVE) {
            throw new BusinessRuleException(
                    "Account is deactivated. Contact your administrator.",
                    HttpStatus.FORBIDDEN
            );
        }

        return otpService.resendLoginOtp(user, req.challengeToken());
    }

    public ForgotPasswordResponse requestPasswordReset(ForgotPasswordRequest req) {
        Optional<User> activeUser = userRepository.findByEmailIgnoreCase(req.email().trim())
                .filter(u -> u.getAccountStatus() == AccountStatus.ACTIVE);

        otpService.requestPasswordResetOtp(req.email(), activeUser);

        return new ForgotPasswordResponse(
                "If an account exists for that email address, a 6-digit verification code has been sent.",
                OtpService.OTP_EXPIRY_SECONDS,
                OtpService.RESEND_COOLDOWN_SECONDS
        );
    }

    public VerifyResetOtpResponse verifyPasswordResetOtp(VerifyResetOtpRequest req) {
        Optional<User> activeUser = userRepository.findByEmailIgnoreCase(req.email().trim())
                .filter(u -> u.getAccountStatus() == AccountStatus.ACTIVE);

        String resetToken = otpService.verifyPasswordResetOtp(
                req.email(),
                req.otp(),
                activeUser
        );

        return new VerifyResetOtpResponse(
                resetToken,
                OtpService.RESET_TOKEN_EXPIRY_SECONDS
        );
    }

    public void resetPassword(ResetPasswordRequest req) {
        if (!req.newPassword().equals(req.confirmPassword())) {
            throw new BusinessRuleException(
                    "Passwords do not match.",
                    HttpStatus.BAD_REQUEST
            );
        }

        String userId = otpService.consumePasswordResetTokenAndGetUserId(
                req.email(),
                req.resetToken()
        );

        User user = userRepository.findById(userId)
                .filter(u -> u.getAccountStatus() == AccountStatus.ACTIVE)
                .orElseThrow(() -> new BusinessRuleException(
                        "Account is no longer active or available.",
                        HttpStatus.FORBIDDEN
                ));

        user.setPassword(passwordEncoder.encode(req.newPassword()));
        user.setUpdatedAt(Instant.now());

        User saved = userRepository.save(user);

        // Send confirmation only after the password is saved successfully.
        emailService.sendPasswordChangedConfirmationEmail(
                saved.getEmail(),
                saved.getFullName()
        );
    }
}
