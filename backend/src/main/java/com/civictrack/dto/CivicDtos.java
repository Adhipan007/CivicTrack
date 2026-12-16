package com.civictrack.dto;

import com.civictrack.document.AccountStatus;
import com.civictrack.document.ReportPriority;
import com.civictrack.document.ReportStatus;
import com.civictrack.document.Role;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;

public class CivicDtos {

    public record RegisterRequest(
            @NotBlank @Size(min = 2, max = 80) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            @Size(max = 30) String phone
    ) {}

    public record LoginRequest(
            @NotBlank @Email String email,
            @NotBlank String password
    ) {}

    public record UserDto(
            String id,
            String fullName,
            String email,
            String phone,
            Role role,
            AccountStatus accountStatus,
            Instant createdAt,
            Instant updatedAt
    ) {}

    public record AuthPayload(String token, UserDto user) {}

    public record LoginChallengePayload(
            boolean otpRequired,
            String challengeToken,
            String maskedEmail,
            int expiresInSeconds,
            int resendCooldownSeconds
    ) {}

    public record VerifyLoginOtpRequest(
            @NotBlank @Email String email,
            @NotBlank String challengeToken,
            @NotBlank @Pattern(regexp = "^\\d{6}$", message = "Verification code must be a 6-digit number.") String otp
    ) {}

    public record ResendLoginOtpRequest(
            @NotBlank @Email String email,
            @NotBlank String challengeToken
    ) {}

    public record ForgotPasswordRequest(
            @NotBlank @Email String email
    ) {}

    public record ForgotPasswordResponse(
            String message,
            int expiresInSeconds,
            int resendCooldownSeconds
    ) {}

    public record VerifyResetOtpRequest(
            @NotBlank @Email String email,
            @NotBlank @Pattern(regexp = "^\\d{6}$", message = "Verification code must be a 6-digit number.") String otp
    ) {}

    public record VerifyResetOtpResponse(
            String resetToken,
            int expiresInSeconds
    ) {}

    public record ResetPasswordRequest(
            @NotBlank @Email String email,
            @NotBlank String resetToken,
            @NotBlank @Size(min = 8, max = 100) String newPassword,
            @NotBlank String confirmPassword
    ) {}

    public record CreateStaffRequest(
            @NotBlank @Size(min = 2, max = 80) String fullName,
            @NotBlank @Email String email,
            @NotBlank @Size(min = 8, max = 100) String password,
            String phone,
            Role role
    ) {}

    public record CategoryRequest(
            @NotBlank @Size(min = 3, max = 80) String name,
            @Size(max = 300) String description,
            boolean active
    ) {}

    public record CategoryDto(
            String id,
            String name,
            String description,
            boolean active,
            Instant createdAt
    ) {}

    public record ReportCreateJsonRequest(
            @NotBlank @Size(min = 5, max = 140) String title,
            @NotBlank @Size(min = 15, max = 2000) String description,
            @NotBlank String categoryId,
            @NotBlank @Size(min = 4, max = 240) String location,
            @DecimalMin("-90.0") @DecimalMax("90.0") Double latitude,
            @DecimalMin("-180.0") @DecimalMax("180.0") Double longitude
    ) {}

    public record ReportUpdateRequest(
            @NotBlank @Size(min = 5, max = 140) String title,
            @NotBlank @Size(min = 15, max = 2000) String description,
            @NotBlank String categoryId,
            @NotBlank @Size(min = 4, max = 240) String location
    ) {}

    public record ReportDto(
            String id,
            String referenceNumber,
            String title,
            String description,
            String categoryId,
            String categoryName,
            String location,
            Double latitude,
            Double longitude,
            List<String> imageUrls,
            String residentId,
            String residentName,
            String assignedStaffId,
            String assignedStaffName,
            ReportPriority priority,
            ReportStatus status,
            Instant dueDate,
            boolean overdue,
            Instant createdAt,
            Instant updatedAt,
            Instant resolvedAt
    ) {}

    public record AssignRequest(@NotBlank String assignedStaffId) {}
    public record PriorityRequest(@NotNull ReportPriority priority) {}
    public record StatusRequest(@NotNull ReportStatus status, String note) {}
    public record CommentRequest(@NotBlank @Size(max = 1500) String message, boolean requestInformation) {}

    public record CommentDto(
            String id,
            String reportId,
            String senderId,
            String senderName,
            Role senderRole,
            String message,
            @JsonProperty("isClarificationRequest") boolean isClarificationRequest,
            Instant createdAt
    ) {}

    public record ActivityLogDto(
            String id,
            String reportId,
            String reportReference,
            String performedBy,
            String performedByName,
            String action,
            String oldValue,
            String newValue,
            String description,
            Instant createdAt
    ) {}

    public record NotificationDto(
            String id,
            String userId,
            String reportId,
            String title,
            String message,
            @JsonProperty("isRead") boolean isRead,
            Instant createdAt
    ) {}

    public record AppSettingsUpdateRequest(
            @NotBlank @Size(min = 2, max = 120) String municipalityName,
            @Min(1) @Max(60) int defaultSlaDays,
            @Min(1) @Max(30) int highSlaDays,
            @Min(1) @Max(14) int urgentSlaDays,
            boolean allowPublicTracking,
            @Min(1) @Max(8) int maxImagesPerReport
    ) {}

    public record PagedResponse<T>(
            List<T> content,
            int page,
            int size,
            long totalElements,
            int totalPages
    ) {}
}
