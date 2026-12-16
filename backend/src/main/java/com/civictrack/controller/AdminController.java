package com.civictrack.controller;

import com.civictrack.document.ActivityLog;
import com.civictrack.document.AppSettings;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.ActivityLogRepository;
import com.civictrack.repository.AppSettingsRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final ActivityLogRepository activityLogRepository;
    private final AppSettingsRepository settingsRepository;
    private final CivicMapper mapper;

    public AdminController(
            ActivityLogRepository activityLogRepository,
            AppSettingsRepository settingsRepository,
            CivicMapper mapper
    ) {
        this.activityLogRepository = activityLogRepository;
        this.settingsRepository = settingsRepository;
        this.mapper = mapper;
    }

    @GetMapping("/audit-logs")
    @PreAuthorize("hasAnyRole('ADMIN', 'STAFF')")
    public ResponseEntity<ApiResponse<PagedResponse<ActivityLogDto>>> auditLogs(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String action,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size
    ) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));

        List<ActivityLogDto> logs = activityLogRepository
                .findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(mapper::toActivityLogDto)
                .toList();

        if (action != null && !action.isBlank()) {
            String actFilter = action.trim();
            logs = logs.stream().filter(l -> actFilter.equalsIgnoreCase(l.action())).toList();
        }
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            logs = logs.stream()
                    .filter(l -> (l.reportReference() != null && l.reportReference().toLowerCase().contains(q))
                            || (l.performedByName() != null && l.performedByName().toLowerCase().contains(q))
                            || (l.description() != null && l.description().toLowerCase().contains(q)))
                    .toList();
        }

        int totalElements = logs.size();
        int totalPages = Math.max(1, (int) Math.ceil((double) totalElements / safeSize));
        int fromIndex = Math.min(safePage * safeSize, totalElements);
        int toIndex = Math.min(fromIndex + safeSize, totalElements);

        var paged = new PagedResponse<>(
                logs.subList(fromIndex, toIndex),
                safePage, safeSize, totalElements, totalPages
        );
        return ResponseEntity.ok(ApiResponse.ok(paged));
    }

    @GetMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<AppSettings>> getSettings() {
        AppSettings settings = settingsRepository.findById("global").orElseGet(() -> {
            AppSettings defaults = new AppSettings();
            defaults.setMunicipalityName("City Public Works");
            defaults.setDefaultSlaDays(7);
            defaults.setHighSlaDays(3);
            defaults.setUrgentSlaDays(1);
            defaults.setAllowPublicTracking(true);
            defaults.setMaxImagesPerReport(4);
            defaults.setUpdatedAt(Instant.now());
            return defaults;
        });
        return ResponseEntity.ok(ApiResponse.ok(settings));
    }

    @PutMapping("/settings")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<AppSettings>> updateSettings(@Valid @RequestBody AppSettingsUpdateRequest payload) {
        AppSettings settings = settingsRepository.findById("global").orElseGet(AppSettings::new);
        settings.setId("global");
        settings.setMunicipalityName(payload.municipalityName().trim());
        settings.setDefaultSlaDays(payload.defaultSlaDays());
        settings.setHighSlaDays(payload.highSlaDays());
        settings.setUrgentSlaDays(payload.urgentSlaDays());
        settings.setAllowPublicTracking(payload.allowPublicTracking());
        settings.setMaxImagesPerReport(payload.maxImagesPerReport());
        settings.setUpdatedAt(Instant.now());
        return ResponseEntity.ok(ApiResponse.ok("Settings updated.", settingsRepository.save(settings)));
    }
}
