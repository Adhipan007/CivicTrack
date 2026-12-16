package com.civictrack.service;

import com.civictrack.document.OtpPurpose;
import com.civictrack.document.OtpRecord;
import com.civictrack.document.User;
import com.civictrack.dto.CivicDtos.LoginChallengePayload;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.repository.OtpRecordRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.HexFormat;
import java.util.List;
import java.util.Optional;

@Service
public class OtpService {

    public static final int OTP_EXPIRY_SECONDS = 300;
    public static final int RESEND_COOLDOWN_SECONDS = 60;
    public static final int MAX_ATTEMPTS = 5;
    public static final int RESET_TOKEN_EXPIRY_SECONDS = 600;

    private final OtpRecordRepository otpRecordRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final SecureRandom secureRandom;
    private final Clock clock;

    @Autowired
    public OtpService(
            OtpRecordRepository otpRecordRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService
    ) {
        this(otpRecordRepository, passwordEncoder, emailService, Clock.systemUTC());
    }

    public OtpService(
            OtpRecordRepository otpRecordRepository,
            PasswordEncoder passwordEncoder,
            EmailService emailService,
            Clock clock
    ) {
        this.otpRecordRepository = otpRecordRepository;
        this.passwordEncoder = passwordEncoder;
        this.emailService = emailService;
        this.secureRandom = new SecureRandom();
        this.clock = clock;
    }

    public LoginChallengePayload issueLoginOtp(User user) {
        Instant now = clock.instant();
        String email = normalizeEmail(user.getEmail());
        invalidateExistingOtps(email, OtpPurpose.LOGIN, now);

        String otp = generateNumericOtp();
        String challengeToken = generateRandomToken();

        OtpRecord record = new OtpRecord();
        record.setEmail(email);
        record.setUserId(user.getId());
        record.setPurpose(OtpPurpose.LOGIN);
        record.setChallengeTokenHash(sha256Hex(challengeToken));
        record.setOtpHash(passwordEncoder.encode(otp));
        record.setAttemptCount(0);
        record.setVerified(false);
        record.setUsed(false);
        record.setLastSentAt(now);
        record.setExpiresAt(now.plusSeconds(OTP_EXPIRY_SECONDS));
        record.setCreatedAt(now);

        OtpRecord saved = otpRecordRepository.save(record);
        try {
            emailService.sendLoginOtpEmail(email, user.getFullName(), otp);
        } catch (RuntimeException ex) {
            saved.setUsed(true);
            saved.setUsedAt(now);
            otpRecordRepository.save(saved);
            throw ex;
        }

        return new LoginChallengePayload(
                true,
                challengeToken,
                maskEmail(email),
                OTP_EXPIRY_SECONDS,
                RESEND_COOLDOWN_SECONDS
        );
    }

    public LoginChallengePayload resendLoginOtp(User user, String challengeToken) {
        Instant now = clock.instant();
        String email = normalizeEmail(user.getEmail());
        OtpRecord current = otpRecordRepository
                .findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, OtpPurpose.LOGIN)
                .orElseThrow(() -> new BusinessRuleException(
                        "Login verification session expired. Please sign in again.",
                        HttpStatus.BAD_REQUEST
                ));

        if (current.isUsed() || current.isVerified()
                || !user.getId().equals(current.getUserId())
                || !matchesTokenHash(challengeToken, current.getChallengeTokenHash())) {
            throw new BusinessRuleException(
                    "Login verification session is invalid or expired. Please sign in again.",
                    HttpStatus.BAD_REQUEST
            );
        }

        enforceResendCooldown(current, now);
        return issueLoginOtp(user);
    }

    public void verifyLoginOtp(User user, String challengeToken, String otp) {
        Instant now = clock.instant();
        String email = normalizeEmail(user.getEmail());
        OtpRecord record = otpRecordRepository
                .findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, OtpPurpose.LOGIN)
                .orElseThrow(() -> new BusinessRuleException(
                        "No active verification code found. Please sign in again.",
                        HttpStatus.BAD_REQUEST
                ));

        if (record.isUsed() || record.isVerified()
                || !user.getId().equals(record.getUserId())
                || !matchesTokenHash(challengeToken, record.getChallengeTokenHash())) {
            throw new BusinessRuleException(
                    "Verification code is invalid or already used. Please sign in again.",
                    HttpStatus.BAD_REQUEST
            );
        }

        verifyOtpCodeAgainstRecord(record, otp, now);
    }

    public void requestPasswordResetOtp(String rawEmail, Optional<User> activeUserOpt) {
        Instant now = clock.instant();
        String email = normalizeEmail(rawEmail);
        Optional<OtpRecord> latestOpt = otpRecordRepository
                .findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, OtpPurpose.PASSWORD_RESET);

        if (latestOpt.isPresent()) {
            enforceResendCooldown(latestOpt.get(), now);
        }

        invalidateExistingOtps(email, OtpPurpose.PASSWORD_RESET, now);

        if (activeUserOpt.isPresent()) {
            User user = activeUserOpt.get();
            String otp = generateNumericOtp();

            OtpRecord record = new OtpRecord();
            record.setEmail(email);
            record.setUserId(user.getId());
            record.setPurpose(OtpPurpose.PASSWORD_RESET);
            record.setOtpHash(passwordEncoder.encode(otp));
            record.setAttemptCount(0);
            record.setVerified(false);
            record.setUsed(false);
            record.setResetTokenUsed(false);
            record.setLastSentAt(now);
            record.setExpiresAt(now.plusSeconds(OTP_EXPIRY_SECONDS));
            record.setCreatedAt(now);

            OtpRecord saved = otpRecordRepository.save(record);
            try {
                emailService.sendPasswordResetOtpEmail(email, user.getFullName(), otp);
            } catch (RuntimeException ex) {
                saved.setUsed(true);
                saved.setUsedAt(now);
                otpRecordRepository.save(saved);
                throw ex;
            }
        } else {
            // Store a non-issuing cooldown marker so unregistered/inactive emails observe
            // the same cooldown behavior without leaking account existence.
            OtpRecord cooldownMarker = new OtpRecord();
            cooldownMarker.setEmail(email);
            cooldownMarker.setUserId(null);
            cooldownMarker.setPurpose(OtpPurpose.PASSWORD_RESET);
            cooldownMarker.setAttemptCount(0);
            cooldownMarker.setVerified(false);
            cooldownMarker.setUsed(true);
            cooldownMarker.setResetTokenUsed(true);
            cooldownMarker.setLastSentAt(now);
            cooldownMarker.setExpiresAt(now);
            cooldownMarker.setCreatedAt(now);
            otpRecordRepository.save(cooldownMarker);
        }
    }

    public String verifyPasswordResetOtp(String rawEmail, String otp, Optional<User> activeUserOpt) {
        Instant now = clock.instant();
        String email = normalizeEmail(rawEmail);
        OtpRecord record = otpRecordRepository
                .findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, OtpPurpose.PASSWORD_RESET)
                .orElse(null);

        if (activeUserOpt.isEmpty() || record == null || record.getUserId() == null
                || !activeUserOpt.get().getId().equals(record.getUserId())
                || record.isUsed() || record.isVerified() || record.getOtpHash() == null) {
            throw new BusinessRuleException(
                    "Invalid or expired verification code.",
                    HttpStatus.BAD_REQUEST
            );
        }

        verifyOtpCodeAgainstRecord(record, otp, now);

        String resetToken = generateRandomToken();
        record.setResetTokenHash(sha256Hex(resetToken));
        record.setResetTokenExpiresAt(now.plusSeconds(RESET_TOKEN_EXPIRY_SECONDS));
        record.setResetTokenUsed(false);
        otpRecordRepository.save(record);
        return resetToken;
    }

    public String consumePasswordResetTokenAndGetUserId(String rawEmail, String resetToken) {
        Instant now = clock.instant();
        String email = normalizeEmail(rawEmail);
        OtpRecord record = otpRecordRepository
                .findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, OtpPurpose.PASSWORD_RESET)
                .orElseThrow(() -> new BusinessRuleException(
                        "Password reset session is invalid or expired. Please request a new code.",
                        HttpStatus.BAD_REQUEST
                ));

        if (!record.isVerified()
                || record.isResetTokenUsed()
                || record.getUserId() == null
                || record.getResetTokenExpiresAt() == null
                || !now.isBefore(record.getResetTokenExpiresAt())
                || !matchesTokenHash(resetToken, record.getResetTokenHash())) {
            throw new BusinessRuleException(
                    "Password reset session is invalid or expired. Please request a new code.",
                    HttpStatus.BAD_REQUEST
            );
        }

        invalidateExistingOtps(email, OtpPurpose.PASSWORD_RESET, now);
        return record.getUserId();
    }

    public void clearAllForEmail(String email) {
        if (email != null && !email.isBlank()) {
            otpRecordRepository.deleteByEmailIgnoreCase(normalizeEmail(email));
        }
    }

    private void verifyOtpCodeAgainstRecord(OtpRecord record, String rawOtp, Instant now) {
        if (record.getExpiresAt() == null || !now.isBefore(record.getExpiresAt())) {
            record.setUsed(true);
            record.setUsedAt(now);
            otpRecordRepository.save(record);
            throw new BusinessRuleException(
                    "Verification code has expired. Please request a new code.",
                    HttpStatus.BAD_REQUEST
            );
        }

        if (record.getAttemptCount() >= MAX_ATTEMPTS) {
            record.setUsed(true);
            record.setUsedAt(now);
            otpRecordRepository.save(record);
            throw new BusinessRuleException(
                    "Maximum verification attempts exceeded. Please request a new code.",
                    HttpStatus.TOO_MANY_REQUESTS
            );
        }

        String candidate = rawOtp != null ? rawOtp.trim() : "";
        if (candidate.length() != 6 || !passwordEncoder.matches(candidate, record.getOtpHash())) {
            int nextAttempts = record.getAttemptCount() + 1;
            record.setAttemptCount(nextAttempts);
            if (nextAttempts >= MAX_ATTEMPTS) {
                record.setUsed(true);
                record.setUsedAt(now);
                otpRecordRepository.save(record);
                throw new BusinessRuleException(
                        "Maximum verification attempts exceeded. Please request a new code.",
                        HttpStatus.TOO_MANY_REQUESTS
                );
            }
            otpRecordRepository.save(record);
            int remaining = MAX_ATTEMPTS - nextAttempts;
            throw new BusinessRuleException(
                    "Invalid verification code. " + remaining + (remaining == 1 ? " attempt remaining." : " attempts remaining."),
                    HttpStatus.UNAUTHORIZED
            );
        }

        record.setVerified(true);
        record.setUsed(true);
        record.setUsedAt(now);
        otpRecordRepository.save(record);
    }

    private void enforceResendCooldown(OtpRecord latest, Instant now) {
        if (latest.getLastSentAt() == null) {
            return;
        }
        Instant allowedAt = latest.getLastSentAt().plusSeconds(RESEND_COOLDOWN_SECONDS);
        if (now.isBefore(allowedAt)) {
            long waitSeconds = Math.max(1, Duration.between(now, allowedAt).getSeconds());
            throw new BusinessRuleException(
                    "Please wait " + waitSeconds + "s before requesting a new verification code.",
                    HttpStatus.TOO_MANY_REQUESTS
            );
        }
    }

    private void invalidateExistingOtps(String email, OtpPurpose purpose, Instant now) {
        List<OtpRecord> existing = otpRecordRepository.findByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(email, purpose);
        boolean dirty = false;
        for (OtpRecord rec : existing) {
            if (!rec.isUsed() || !rec.isResetTokenUsed()) {
                rec.setUsed(true);
                rec.setResetTokenUsed(true);
                if (rec.getUsedAt() == null) {
                    rec.setUsedAt(now);
                }
                dirty = true;
            }
        }
        if (dirty) {
            otpRecordRepository.saveAll(existing);
        }
    }

    private String generateNumericOtp() {
        return String.format("%06d", secureRandom.nextInt(1_000_000));
    }

    private String generateRandomToken() {
        byte[] bytes = new byte[32];
        secureRandom.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private static String sha256Hex(String value) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            byte[] digest = md.digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException ex) {
            throw new IllegalStateException("SHA-256 unavailable", ex);
        }
    }

    private static boolean matchesTokenHash(String rawToken, String expectedHash) {
        if (rawToken == null || rawToken.isBlank() || expectedHash == null || expectedHash.isBlank()) {
            return false;
        }
        String candidateHash = sha256Hex(rawToken.trim());
        return MessageDigest.isEqual(
                candidateHash.getBytes(StandardCharsets.UTF_8),
                expectedHash.getBytes(StandardCharsets.UTF_8)
        );
    }

    private static String normalizeEmail(String email) {
        return email == null ? "" : email.trim().toLowerCase();
    }

    static String maskEmail(String email) {
        int at = email.indexOf('@');
        if (at <= 1) {
            return "***" + (at >= 0 ? email.substring(at) : "");
        }
        String local = email.substring(0, at);
        String domain = email.substring(at);
        if (local.length() <= 2) {
            return local.charAt(0) + "*" + domain;
        }
        return local.charAt(0) + "***" + local.charAt(local.length() - 1) + domain;
    }
}
