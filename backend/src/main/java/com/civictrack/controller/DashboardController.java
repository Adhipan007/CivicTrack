package com.civictrack.controller;

import com.civictrack.document.*;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.*;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final ReportRepository reportRepository;
    private final UserRepository userRepository;
    private final CategoryRepository categoryRepository;
    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;
    private final CivicMapper mapper;

    public DashboardController(
            ReportRepository reportRepository,
            UserRepository userRepository,
            CategoryRepository categoryRepository,
            ActivityLogRepository activityLogRepository,
            NotificationRepository notificationRepository,
            CivicMapper mapper
    ) {
        this.reportRepository = reportRepository;
        this.userRepository = userRepository;
        this.categoryRepository = categoryRepository;
        this.activityLogRepository = activityLogRepository;
        this.notificationRepository = notificationRepository;
        this.mapper = mapper;
    }

    @GetMapping("/resident")
    public ResponseEntity<ApiResponse<Map<String, Object>>> resident(@AuthenticationPrincipal User caller) {
        List<Report> mine = reportRepository.findByResidentIdOrderByCreatedAtDesc(caller.getId());
        long open = mine.stream()
                .filter(r -> r.getStatus() == ReportStatus.OPEN
                        || r.getStatus() == ReportStatus.ASSIGNED
                        || r.getStatus() == ReportStatus.AWAITING_INFORMATION)
                .count();
        long inProgress = mine.stream().filter(r -> r.getStatus() == ReportStatus.IN_PROGRESS).count();
        long resolved = mine.stream()
                .filter(r -> r.getStatus() == ReportStatus.RESOLVED || r.getStatus() == ReportStatus.CLOSED)
                .count();
        long awaitingInfo = mine.stream()
                .filter(r -> r.getStatus() == ReportStatus.AWAITING_INFORMATION)
                .count();

        List<ReportDto> recentReports = mine.stream()
                .limit(5)
                .map(mapper::toReportDto)
                .toList();
        List<NotificationDto> recentNotifications = notificationRepository
                .findByUserIdOrderByCreatedAtDesc(caller.getId())
                .stream()
                .limit(5)
                .map(mapper::toNotificationDto)
                .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("totalReports", mine.size());
        payload.put("openReports", open);
        payload.put("inProgressReports", inProgress);
        payload.put("resolvedReports", resolved);
        payload.put("awaitingInfoReports", awaitingInfo);
        payload.put("recentReports", recentReports);
        payload.put("recentNotifications", recentNotifications);
        return ResponseEntity.ok(ApiResponse.ok(payload));
    }

    @GetMapping("/staff")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> staff(@AuthenticationPrincipal User caller) {
        List<Report> all = reportRepository.findAll();
        long open = all.stream().filter(r -> r.getStatus() == ReportStatus.OPEN).count();
        long assigned = all.stream().filter(r -> r.getStatus() == ReportStatus.ASSIGNED).count();
        long inProgress = all.stream().filter(r -> r.getStatus() == ReportStatus.IN_PROGRESS).count();
        long resolved = all.stream()
                .filter(r -> r.getStatus() == ReportStatus.RESOLVED || r.getStatus() == ReportStatus.CLOSED)
                .count();
        long overdue = all.stream().filter(Report::isOverdue).count();
        List<Report> assignedToMeEntities = caller != null && caller.getId() != null
                ? reportRepository.findByAssignedStaffIdOrderByUpdatedAtDesc(caller.getId())
                : List.of();
        List<ReportDto> assignedToMeReports = assignedToMeEntities.stream()
                .map(mapper::toReportDto)
                .toList();
        long assignedToMe = assignedToMeReports.size();

        List<ActivityLogDto> recentActivities = activityLogRepository
                .findAllByOrderByCreatedAtDesc(PageRequest.of(0, 8))
                .getContent()
                .stream()
                .map(mapper::toActivityLogDto)
                .toList();

        List<ReportDto> priorityQueue = all.stream()
                .filter(r -> r.isOverdue() || r.getPriority() == ReportPriority.URGENT)
                .sorted(Comparator.comparing(Report::getCreatedAt, Comparator.nullsLast(Comparator.reverseOrder())))
                .limit(5)
                .map(mapper::toReportDto)
                .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("totalReports", all.size());
        payload.put("openReports", open);
        payload.put("assignedReports", assigned);
        payload.put("inProgressReports", inProgress);
        payload.put("resolvedReports", resolved);
        payload.put("overdueReports", overdue);
        payload.put("assignedToMeCount", assignedToMe);
        payload.put("assignedToMeReports", assignedToMeReports);
        payload.put("recentActivities", recentActivities);
        payload.put("priorityQueue", priorityQueue);
        return ResponseEntity.ok(ApiResponse.ok(payload));
    }

    @GetMapping("/admin")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<Map<String, Object>>> admin() {
        List<Report> all = reportRepository.findAll();
        List<User> allUsers = userRepository.findAll();

        long open = all.stream().filter(r -> r.getStatus() == ReportStatus.OPEN).count();
        long assigned = all.stream().filter(r -> r.getStatus() == ReportStatus.ASSIGNED).count();
        long inProgress = all.stream().filter(r -> r.getStatus() == ReportStatus.IN_PROGRESS).count();
        long awaitingInfo = all.stream().filter(r -> r.getStatus() == ReportStatus.AWAITING_INFORMATION).count();
        long resolved = all.stream()
                .filter(r -> r.getStatus() == ReportStatus.RESOLVED || r.getStatus() == ReportStatus.CLOSED)
                .count();
        long overdue = all.stream().filter(Report::isOverdue).count();

        List<Map<String, Object>> catStats = categoryRepository.findAll().stream().map(c -> {
            List<Report> catReports = all.stream()
                    .filter(r -> c.getId().equals(r.getCategoryId()))
                    .toList();
            long catOpen = catReports.stream()
                    .filter(r -> r.getStatus() != ReportStatus.RESOLVED && r.getStatus() != ReportStatus.CLOSED)
                    .count();
            long catResolved = catReports.stream()
                    .filter(r -> r.getStatus() == ReportStatus.RESOLVED || r.getStatus() == ReportStatus.CLOSED)
                    .count();
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("categoryId", c.getId());
            item.put("categoryName", c.getName());
            item.put("total", catReports.size());
            item.put("open", catOpen);
            item.put("resolved", catResolved);
            return item;
        }).toList();

        Map<ReportStatus, String> statusLabels = Map.of(
                ReportStatus.OPEN, "Open",
                ReportStatus.ASSIGNED, "Assigned",
                ReportStatus.IN_PROGRESS, "In Progress",
                ReportStatus.AWAITING_INFORMATION, "Awaiting Info",
                ReportStatus.RESOLVED, "Resolved",
                ReportStatus.CLOSED, "Closed"
        );

        List<Map<String, Object>> statusBreakdown = Arrays.stream(ReportStatus.values()).map(st -> {
            long count = all.stream().filter(r -> r.getStatus() == st).count();
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("status", st.name());
            item.put("label", statusLabels.getOrDefault(st, st.name()));
            item.put("count", count);
            return item;
        }).toList();

        Map<ReportPriority, String> priorityLabels = Map.of(
                ReportPriority.LOW, "Low",
                ReportPriority.MEDIUM, "Medium",
                ReportPriority.HIGH, "High",
                ReportPriority.URGENT, "Urgent"
        );

        List<Map<String, Object>> priorityBreakdown = Arrays.stream(ReportPriority.values()).map(pr -> {
            long count = all.stream().filter(r -> r.getPriority() == pr).count();
            Map<String, Object> item = new LinkedHashMap<>();
            item.put("priority", pr.name());
            item.put("label", priorityLabels.getOrDefault(pr, pr.name()));
            item.put("count", count);
            return item;
        }).toList();

        List<ActivityLogDto> recentActivities = activityLogRepository
                .findAllByOrderByCreatedAtDesc(PageRequest.of(0, 10))
                .getContent()
                .stream()
                .map(mapper::toActivityLogDto)
                .toList();

        Map<String, Object> payload = new LinkedHashMap<>();
        payload.put("totalReports", all.size());
        payload.put("openReports", open);
        payload.put("assignedReports", assigned);
        payload.put("inProgressReports", inProgress);
        payload.put("awaitingInfoReports", awaitingInfo);
        payload.put("resolvedReports", resolved);
        payload.put("overdueReports", overdue);
        payload.put("totalUsers", allUsers.size());
        payload.put("totalResidents", allUsers.stream().filter(u -> u.getRole() == Role.RESIDENT).count());
        payload.put("totalStaff", allUsers.stream().filter(u -> u.getRole() == Role.STAFF).count());
        payload.put("activeUsers", allUsers.stream().filter(u -> u.getAccountStatus() == AccountStatus.ACTIVE).count());
        payload.put("categoryStats", catStats);
        payload.put("statusBreakdown", statusBreakdown);
        payload.put("priorityBreakdown", priorityBreakdown);
        payload.put("recentActivities", recentActivities);

        return ResponseEntity.ok(ApiResponse.ok(payload));
    }
}
