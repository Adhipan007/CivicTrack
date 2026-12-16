package com.civictrack.controller;

import com.civictrack.document.AccountStatus;
import com.civictrack.document.Report;
import com.civictrack.document.ReportStatus;
import com.civictrack.document.Role;
import com.civictrack.document.User;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.exception.ResourceNotFoundException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.NotificationRepository;
import com.civictrack.repository.ReportRepository;
import com.civictrack.repository.UserRepository;
import com.civictrack.service.OtpService;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserRepository userRepository;
    private final ReportRepository reportRepository;
    private final NotificationRepository notificationRepository;
    private final OtpService otpService;
    private final PasswordEncoder passwordEncoder;
    private final CivicMapper mapper;

    public UserController(
            UserRepository userRepository,
            ReportRepository reportRepository,
            NotificationRepository notificationRepository,
            OtpService otpService,
            PasswordEncoder passwordEncoder,
            CivicMapper mapper
    ) {
        this.userRepository = userRepository;
        this.reportRepository = reportRepository;
        this.notificationRepository = notificationRepository;
        this.otpService = otpService;
        this.passwordEncoder = passwordEncoder;
        this.mapper = mapper;
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<PagedResponse<UserDto>>> listUsers(
            @AuthenticationPrincipal User caller,
            @RequestParam(required = false) String role,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String search,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        List<User> users = userRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"));

        if (caller.getRole() == Role.STAFF) {
            users = users.stream()
                    .filter(u -> u.getRole() == Role.STAFF && u.getAccountStatus() == AccountStatus.ACTIVE)
                    .toList();
        } else {
            if (role != null && !role.isBlank()) {
                users = users.stream().filter(u -> u.getRole().name().equalsIgnoreCase(role.trim())).toList();
            }
            if (status != null && !status.isBlank()) {
                users = users.stream().filter(u -> u.getAccountStatus().name().equalsIgnoreCase(status.trim())).toList();
            }
        }

        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            users = users.stream()
                    .filter(u -> (u.getFullName() != null && u.getFullName().toLowerCase().contains(q))
                            || (u.getEmail() != null && u.getEmail().toLowerCase().contains(q))
                            || (u.getPhone() != null && u.getPhone().toLowerCase().contains(q)))
                    .toList();
        }

        int totalElements = users.size();
        int totalPages = Math.max(1, (int) Math.ceil((double) totalElements / safeSize));
        int fromIndex = Math.min(safePage * safeSize, totalElements);
        int toIndex = Math.min(fromIndex + safeSize, totalElements);
        List<UserDto> content = users.subList(fromIndex, toIndex).stream().map(mapper::toUserDto).toList();

        return ResponseEntity.ok(ApiResponse.ok(new PagedResponse<>(content, safePage, safeSize, totalElements, totalPages)));
    }

    @PostMapping("/staff")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDto>> createStaff(@Valid @RequestBody CreateStaffRequest req) {
        if (userRepository.existsByEmailIgnoreCase(req.email().trim())) {
            throw new BusinessRuleException("Email is already registered.", HttpStatus.CONFLICT);
        }
        Instant now = Instant.now();
        User u = new User();
        u.setFullName(req.fullName().trim());
        u.setEmail(req.email().trim().toLowerCase());
        u.setPassword(passwordEncoder.encode(req.password()));
        u.setPhone(req.phone() != null ? req.phone().trim() : "");
        u.setRole(req.role() == Role.ADMIN ? Role.ADMIN : Role.STAFF);
        u.setAccountStatus(AccountStatus.ACTIVE);
        u.setCreatedAt(now);
        u.setUpdatedAt(now);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Staff account created.", mapper.toUserDto(userRepository.save(u))));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<UserDto>> getUser(@PathVariable String id, @AuthenticationPrincipal User caller) {
        if (caller.getRole() != Role.ADMIN && !caller.getId().equals(id)) {
            throw new BusinessRuleException("Access denied.", HttpStatus.FORBIDDEN);
        }
        User u = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        return ResponseEntity.ok(ApiResponse.ok(mapper.toUserDto(u)));
    }

    @PutMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDto>> updateUser(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User caller
    ) {
        User target = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        String fullName = body.getOrDefault("fullName", target.getFullName()).trim();
        if (fullName.length() < 2 || fullName.length() > 80) {
            throw new BusinessRuleException("Full name must be between 2 and 80 characters.", HttpStatus.BAD_REQUEST);
        }
        String phone = body.getOrDefault("phone", target.getPhone() != null ? target.getPhone() : "").trim();
        Role nextRole = target.getRole();
        String roleRaw = body.get("role");
        if (roleRaw != null && !roleRaw.isBlank()) {
            try {
                nextRole = Role.valueOf(roleRaw.trim().toUpperCase());
            } catch (IllegalArgumentException ex) {
                throw new BusinessRuleException("Invalid user role.", HttpStatus.BAD_REQUEST);
            }
        }
        if (target.getId().equals(caller.getId()) && nextRole != Role.ADMIN) {
            throw new BusinessRuleException("Administrators cannot downgrade their own role.", HttpStatus.BAD_REQUEST);
        }
        target.setFullName(fullName);
        target.setPhone(phone);
        target.setRole(nextRole);
        target.setUpdatedAt(Instant.now());
        return ResponseEntity.ok(ApiResponse.ok("User updated successfully.", mapper.toUserDto(userRepository.save(target))));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<UserDto>> updateStatus(
            @PathVariable String id,
            @RequestBody Map<String, String> body,
            @AuthenticationPrincipal User caller
    ) {
        User target = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        AccountStatus nextStatus;
        try {
            nextStatus = AccountStatus.valueOf(body.getOrDefault("accountStatus", "ACTIVE").trim().toUpperCase());
        } catch (IllegalArgumentException ex) {
            throw new BusinessRuleException("Account status must be ACTIVE or INACTIVE.", HttpStatus.BAD_REQUEST);
        }
        if (target.getId().equals(caller.getId()) && nextStatus == AccountStatus.INACTIVE) {
            throw new BusinessRuleException("Cannot deactivate your own active admin account.", HttpStatus.BAD_REQUEST);
        }
        target.setAccountStatus(nextStatus);
        target.setUpdatedAt(Instant.now());
        if (nextStatus == AccountStatus.INACTIVE) {
            otpService.clearAllForEmail(target.getEmail());
        }
        return ResponseEntity.ok(ApiResponse.ok("Account status updated.", mapper.toUserDto(userRepository.save(target))));
    }

    @DeleteMapping("/{id}")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Void>> deleteUser(
            @PathVariable String id,
            @AuthenticationPrincipal User caller
    ) {
        User target = userRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("User not found."));
        if (target.getId().equals(caller.getId())) {
            throw new BusinessRuleException("Cannot permanently delete your own active admin account.", HttpStatus.BAD_REQUEST);
        }

        Instant now = Instant.now();
        List<Report> assignedReports = reportRepository.findByAssignedStaffId(target.getId());
        List<Report> reportsToUpdate = assignedReports.stream()
                .filter(report -> report.getStatus() != ReportStatus.RESOLVED && report.getStatus() != ReportStatus.CLOSED)
                .peek(report -> {
                    report.setAssignedStaffId(null);
                    if (report.getStatus() == ReportStatus.ASSIGNED) {
                        report.setStatus(ReportStatus.OPEN);
                    }
                    report.setUpdatedAt(now);
                })
                .toList();
        if (!reportsToUpdate.isEmpty()) {
            reportRepository.saveAll(reportsToUpdate);
        }

        notificationRepository.deleteByUserId(target.getId());
        otpService.clearAllForEmail(target.getEmail());
        userRepository.deleteById(target.getId());

        return ResponseEntity.ok(ApiResponse.ok("User account permanently deleted.", null));
    }
}
