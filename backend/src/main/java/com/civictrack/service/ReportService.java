package com.civictrack.service;

import com.civictrack.document.*;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.exception.ResourceNotFoundException;
import com.civictrack.exception.UnauthorizedAccessException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.*;
import com.civictrack.validation.FileValidationService;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.time.Year;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Service
public class ReportService {

    private final ReportRepository reportRepository;
    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final CommentRepository commentRepository;
    private final ActivityLogRepository activityLogRepository;
    private final NotificationRepository notificationRepository;
    private final AppSettingsRepository settingsRepository;
    private final FileValidationService fileValidationService;
    private final CivicMapper mapper;

    public ReportService(
            ReportRepository reportRepository,
            CategoryRepository categoryRepository,
            UserRepository userRepository,
            CommentRepository commentRepository,
            ActivityLogRepository activityLogRepository,
            NotificationRepository notificationRepository,
            AppSettingsRepository settingsRepository,
            FileValidationService fileValidationService,
            CivicMapper mapper
    ) {
        this.reportRepository = reportRepository;
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.commentRepository = commentRepository;
        this.activityLogRepository = activityLogRepository;
        this.notificationRepository = notificationRepository;
        this.settingsRepository = settingsRepository;
        this.fileValidationService = fileValidationService;
        this.mapper = mapper;
    }

    public ReportDto createReport(
            User resident,
            String title,
            String description,
            String categoryId,
            String location,
            Double latitude,
            Double longitude,
            List<MultipartFile> images
    ) {
        String cleanTitle = title != null ? title.trim() : "";
        String cleanDesc = description != null ? description.trim() : "";
        String cleanLoc = location != null ? location.trim() : "";
        if (cleanTitle.length() < 5 || cleanTitle.length() > 140) {
            throw new BusinessRuleException("Title must be between 5 and 140 characters.", HttpStatus.BAD_REQUEST);
        }
        if (cleanDesc.length() < 15 || cleanDesc.length() > 2000) {
            throw new BusinessRuleException("Description must be between 15 and 2000 characters.", HttpStatus.BAD_REQUEST);
        }
        if (cleanLoc.length() < 4 || cleanLoc.length() > 240) {
            throw new BusinessRuleException("Location must be between 4 and 240 characters.", HttpStatus.BAD_REQUEST);
        }
        if (latitude != null && (latitude < -90.0 || latitude > 90.0)) {
            throw new BusinessRuleException("Latitude must be between -90 and 90.", HttpStatus.BAD_REQUEST);
        }
        if (longitude != null && (longitude < -180.0 || longitude > 180.0)) {
            throw new BusinessRuleException("Longitude must be between -180 and 180.", HttpStatus.BAD_REQUEST);
        }

        Category cat = categoryRepository.findById(categoryId)
                .filter(Category::isActive)
                .orElseThrow(() -> new BusinessRuleException("Selected category is invalid or inactive.", HttpStatus.BAD_REQUEST));

        AppSettings settings = settingsRepository.findById("global").orElse(null);
        int maxImages = settings != null && settings.getMaxImagesPerReport() > 0 ? settings.getMaxImagesPerReport() : 4;
        int defaultDays = settings != null && settings.getDefaultSlaDays() > 0 ? settings.getDefaultSlaDays() : 7;

        List<String> imageUrls = fileValidationService.storeValidatedImages(images, maxImages);
        Instant now = Instant.now();

        Report report = new Report();
        report.setReferenceNumber(generateUniqueReferenceNumber());
        report.setTitle(cleanTitle);
        report.setDescription(cleanDesc);
        report.setCategoryId(cat.getId());
        report.setLocation(cleanLoc);
        report.setLatitude(latitude);
        report.setLongitude(longitude);
        report.setImageUrls(imageUrls);
        report.setResidentId(resident.getId());
        report.setPriority(ReportPriority.MEDIUM);
        report.setStatus(ReportStatus.OPEN);
        report.setDueDate(now.plus(defaultDays, ChronoUnit.DAYS));
        report.setCreatedAt(now);
        report.setUpdatedAt(now);

        Report saved = reportRepository.save(report);
        logActivity(saved.getId(), resident.getId(), "REPORT_CREATED", null, "OPEN",
                "Submitted issue " + saved.getReferenceNumber() + " in " + cat.getName() + ".");

        for (User staff : userRepository.findByRole(Role.STAFF)) {
            if (staff.getAccountStatus() == AccountStatus.ACTIVE) {
                notifyUser(staff.getId(), saved.getId(),
                        "New report " + saved.getReferenceNumber(),
                        resident.getFullName() + " reported \"" + saved.getTitle() + "\" at " + saved.getLocation() + ".");
            }
        }
        return mapper.toReportDto(saved);
    }

    public ReportDto updateReport(String reportId, ReportUpdateRequest req, User caller) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        if (caller.getRole() == Role.RESIDENT) {
            if (!report.getResidentId().equals(caller.getId()) ||
                    (report.getStatus() != ReportStatus.OPEN && report.getStatus() != ReportStatus.AWAITING_INFORMATION)) {
                throw new UnauthorizedAccessException("You can only edit your own Open or Awaiting Information reports.");
            }
        }
        if (!categoryRepository.existsById(req.categoryId())) {
            throw new BusinessRuleException("Selected category does not exist.", HttpStatus.BAD_REQUEST);
        }
        report.setTitle(req.title().trim());
        report.setDescription(req.description().trim());
        report.setCategoryId(req.categoryId());
        report.setLocation(req.location().trim());
        report.setUpdatedAt(Instant.now());
        Report saved = reportRepository.save(report);
        logActivity(saved.getId(), caller.getId(), "REPORT_UPDATED", null, null,
                caller.getFullName() + " updated report details.");
        return mapper.toReportDto(saved);
    }

    public ReportDto getReportForUser(String reportId, User caller) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        if (caller.getRole() == Role.RESIDENT && !report.getResidentId().equals(caller.getId())) {
            throw new UnauthorizedAccessException("You are not authorized to access this report.");
        }
        return mapper.toReportDto(report);
    }

    public PagedResponse<ReportDto> listMyReports(
            User caller,
            String search,
            String status,
            String categoryId,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        List<ReportDto> filtered = filterAndSort(
                reportRepository.findByResidentIdOrderByCreatedAtDesc(caller.getId()).stream().map(mapper::toReportDto).toList(),
                search, status, null, categoryId, null, null, sortBy, sortDir
        );
        return paginateReports(filtered, page, size);
    }

    public PagedResponse<ReportDto> listAllReports(
            String search,
            String status,
            String priority,
            String categoryId,
            String assignedStaffId,
            Boolean overdue,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        List<ReportDto> filtered = filterAndSort(
                reportRepository.findAll().stream().map(mapper::toReportDto).toList(),
                search, status, priority, categoryId, assignedStaffId, overdue, sortBy, sortDir
        );
        return paginateReports(filtered, page, size);
    }

    public PagedResponse<ReportDto> listAssignedReports(
            User caller,
            String search,
            String status,
            String priority,
            String categoryId,
            Boolean overdue,
            int page,
            int size,
            String sortBy,
            String sortDir
    ) {
        if (caller == null || caller.getId() == null || caller.getId().isBlank()) {
            throw new UnauthorizedAccessException("Authenticated staff user is required.");
        }
        List<Report> assigned = reportRepository.findByAssignedStaffIdOrderByUpdatedAtDesc(caller.getId());
        List<ReportDto> filtered = filterAndSort(
                assigned.stream().map(mapper::toReportDto).toList(),
                search, status, priority, categoryId, null, overdue, sortBy, sortDir
        );
        return paginateReports(filtered, page, size);
    }

    public java.util.Map<String, Object> trackPublicByReference(String referenceNumber) {
        AppSettings settings = settingsRepository.findById("global").orElse(null);
        if (settings != null && !settings.isAllowPublicTracking()) {
            throw new BusinessRuleException("Public issue tracking is currently disabled.", HttpStatus.FORBIDDEN);
        }
        Report report = reportRepository.findByReferenceNumberIgnoreCase(referenceNumber.trim())
                .orElseThrow(() -> new ResourceNotFoundException("No issue found matching that reference number."));
        ReportDto dto = mapper.toReportDto(report);
        List<ActivityLogDto> history = activityLogRepository.findByReportIdOrderByCreatedAtDesc(report.getId())
                .stream().map(mapper::toActivityLogDto).toList();
        java.util.Map<String, Object> result = new java.util.LinkedHashMap<>();
        result.put("id", dto.id());
        result.put("referenceNumber", dto.referenceNumber());
        result.put("title", dto.title());
        result.put("categoryName", dto.categoryName());
        result.put("location", dto.location());
        result.put("status", dto.status());
        result.put("priority", dto.priority());
        result.put("overdue", dto.overdue());
        result.put("dueDate", dto.dueDate());
        result.put("createdAt", dto.createdAt());
        result.put("updatedAt", dto.updatedAt());
        result.put("resolvedAt", dto.resolvedAt());
        result.put("assignedStaffName", dto.assignedStaffName());
        result.put("history", history);
        return result;
    }

    private List<ReportDto> filterAndSort(
            List<ReportDto> input,
            String search,
            String status,
            String priority,
            String categoryId,
            String assignedStaffId,
            Boolean overdue,
            String sortBy,
            String sortDir
    ) {
        var stream = input.stream();
        if (search != null && !search.isBlank()) {
            String q = search.trim().toLowerCase();
            stream = stream.filter(r -> (r.referenceNumber() != null && r.referenceNumber().toLowerCase().contains(q))
                    || (r.title() != null && r.title().toLowerCase().contains(q))
                    || (r.location() != null && r.location().toLowerCase().contains(q))
                    || (r.residentName() != null && r.residentName().toLowerCase().contains(q)));
        }
        if (status != null && !status.isBlank()) {
            String st = status.trim().toUpperCase();
            stream = stream.filter(r -> r.status() != null && r.status().name().equals(st));
        }
        if (priority != null && !priority.isBlank()) {
            String pr = priority.trim().toUpperCase();
            stream = stream.filter(r -> r.priority() != null && r.priority().name().equals(pr));
        }
        if (categoryId != null && !categoryId.isBlank()) {
            String cid = categoryId.trim();
            stream = stream.filter(r -> cid.equals(r.categoryId()));
        }
        if (assignedStaffId != null && !assignedStaffId.isBlank()) {
            String sid = assignedStaffId.trim();
            if ("UNASSIGNED".equalsIgnoreCase(sid)) {
                stream = stream.filter(r -> r.assignedStaffId() == null || r.assignedStaffId().isBlank());
            } else {
                stream = stream.filter(r -> sid.equals(r.assignedStaffId()));
            }
        }
        if (Boolean.TRUE.equals(overdue)) {
            stream = stream.filter(ReportDto::overdue);
        }

        boolean asc = "asc".equalsIgnoreCase(sortDir);
        java.util.Comparator<ReportDto> cmp;
        if ("dueDate".equalsIgnoreCase(sortBy)) {
            cmp = java.util.Comparator.comparing(ReportDto::dueDate, java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder()));
        } else if ("priority".equalsIgnoreCase(sortBy)) {
            cmp = java.util.Comparator.comparing(r -> r.priority() != null ? r.priority().ordinal() : 0);
        } else if ("updatedAt".equalsIgnoreCase(sortBy)) {
            cmp = java.util.Comparator.comparing(ReportDto::updatedAt, java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder()));
        } else {
            cmp = java.util.Comparator.comparing(ReportDto::createdAt, java.util.Comparator.nullsLast(java.util.Comparator.naturalOrder()));
        }
        if (!asc) {
            cmp = cmp.reversed();
        }
        return stream.sorted(cmp).toList();
    }

    private PagedResponse<ReportDto> paginateReports(List<ReportDto> items, int page, int size) {
        int safePage = Math.max(0, page);
        int safeSize = Math.min(100, Math.max(1, size));
        int totalElements = items.size();
        int totalPages = Math.max(1, (int) Math.ceil((double) totalElements / safeSize));
        int fromIndex = Math.min(safePage * safeSize, totalElements);
        int toIndex = Math.min(fromIndex + safeSize, totalElements);
        return new PagedResponse<>(items.subList(fromIndex, toIndex), safePage, safeSize, totalElements, totalPages);
    }

    public ReportDto assignStaff(String reportId, String staffId, User actor) {
        if (actor == null || actor.getRole() != Role.ADMIN) {
            throw new UnauthorizedAccessException("Only administrators can assign reports to staff.");
        }
        String cleanStaffId = staffId != null ? staffId.trim() : "";
        if (cleanStaffId.isEmpty()) {
            throw new BusinessRuleException("A valid staff user ID is required.", HttpStatus.BAD_REQUEST);
        }
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        User staff = userRepository.findById(cleanStaffId)
                .filter(u -> (u.getRole() == Role.STAFF || u.getRole() == Role.ADMIN) && u.getAccountStatus() == AccountStatus.ACTIVE)
                .orElseThrow(() -> new BusinessRuleException("Assignee must be an active staff account.", HttpStatus.BAD_REQUEST));

        report.setAssignedStaffId(staff.getId());
        if (report.getStatus() == ReportStatus.OPEN) {
            report.setStatus(ReportStatus.ASSIGNED);
        }
        report.setUpdatedAt(Instant.now());
        Report saved = reportRepository.save(report);

        logActivity(saved.getId(), actor.getId(), "ASSIGNED_STAFF", null, staff.getFullName(),
                "Assigned issue to " + staff.getFullName() + ".");
        notifyUser(saved.getResidentId(), saved.getId(),
                saved.getReferenceNumber() + " assigned to " + staff.getFullName(),
                "Your report \"" + saved.getTitle() + "\" has been assigned for review.");
        if (!staff.getId().equals(actor.getId())) {
            notifyUser(staff.getId(), saved.getId(),
                    "Assigned: " + saved.getReferenceNumber(),
                    actor.getFullName() + " assigned \"" + saved.getTitle() + "\" to you.");
        }
        return mapper.toReportDto(saved);
    }

    public ReportDto updatePriority(String reportId, ReportPriority priority, User actor) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        String prev = report.getPriority().name();
        report.setPriority(priority);
        AppSettings settings = settingsRepository.findById("global").orElse(null);
        int days = switch (priority) {
            case URGENT -> settings != null ? settings.getUrgentSlaDays() : 1;
            case HIGH -> settings != null ? settings.getHighSlaDays() : 3;
            case MEDIUM -> settings != null ? settings.getDefaultSlaDays() : 7;
            case LOW -> Math.max(settings != null ? settings.getDefaultSlaDays() : 7, 10);
        };
        if (report.getCreatedAt() != null) {
            report.setDueDate(report.getCreatedAt().plus(days, ChronoUnit.DAYS));
        }
        report.setUpdatedAt(Instant.now());
        Report saved = reportRepository.save(report);
        logActivity(saved.getId(), actor.getId(), "PRIORITY_UPDATED", prev, priority.name(),
                "Changed priority from " + prev + " to " + priority.name() + ".");
        return mapper.toReportDto(saved);
    }

    public ReportDto updateStatus(String reportId, ReportStatus status, String note, User actor) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        if (!isValidStatusTransition(report.getStatus(), status)) {
            throw new BusinessRuleException(
                    "Cannot transition report from " + report.getStatus().name() + " to " + status.name() + ".",
                    HttpStatus.BAD_REQUEST
            );
        }
        String prev = report.getStatus().name();
        report.setStatus(status);
        Instant now = Instant.now();
        report.setUpdatedAt(now);
        if (status == ReportStatus.RESOLVED) {
            report.setResolvedAt(now);
        } else if (status == ReportStatus.IN_PROGRESS) {
            report.setResolvedAt(null);
        }
        Report saved = reportRepository.save(report);
        String desc = (note != null && !note.isBlank()) ? note.trim() : "Updated status from " + prev + " to " + status.name() + ".";
        String action = status == ReportStatus.RESOLVED ? "REPORT_RESOLVED"
                : status == ReportStatus.AWAITING_INFORMATION ? "CLARIFICATION_REQUESTED"
                : "STATUS_CHANGED";
        logActivity(saved.getId(), actor.getId(), action, prev, status.name(), desc);
        notifyUser(saved.getResidentId(), saved.getId(),
                saved.getReferenceNumber() + " status: " + status.name().replace('_', ' '), desc);
        return mapper.toReportDto(saved);
    }

    private boolean isValidStatusTransition(ReportStatus current, ReportStatus next) {
        if (current == null || next == null) return false;
        return switch (current) {
            case OPEN, ASSIGNED -> true;
            case IN_PROGRESS -> next == ReportStatus.IN_PROGRESS || next == ReportStatus.AWAITING_INFORMATION
                    || next == ReportStatus.RESOLVED || next == ReportStatus.CLOSED || next == ReportStatus.ASSIGNED;
            case AWAITING_INFORMATION -> next == ReportStatus.AWAITING_INFORMATION || next == ReportStatus.IN_PROGRESS
                    || next == ReportStatus.ASSIGNED || next == ReportStatus.RESOLVED || next == ReportStatus.CLOSED;
            case RESOLVED -> next == ReportStatus.RESOLVED || next == ReportStatus.CLOSED || next == ReportStatus.IN_PROGRESS;
            case CLOSED -> next == ReportStatus.CLOSED || next == ReportStatus.OPEN;
        };
    }

    public CommentDto addComment(String reportId, CommentRequest req, User sender) {
        Report report = reportRepository.findById(reportId)
                .orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        if (sender.getRole() == Role.RESIDENT && !report.getResidentId().equals(sender.getId())) {
            throw new UnauthorizedAccessException("Cannot comment on another resident's report.");
        }

        Instant now = Instant.now();
        Comment c = new Comment();
        c.setReportId(report.getId());
        c.setSenderId(sender.getId());
        c.setSenderRole(sender.getRole());
        c.setMessage(req.message().trim());
        boolean isClarification = (sender.getRole() == Role.STAFF || sender.getRole() == Role.ADMIN) && req.requestInformation();
        c.setClarificationRequest(isClarification);
        c.setCreatedAt(now);
        Comment saved = commentRepository.save(c);

        if (isClarification) {
            report.setStatus(ReportStatus.AWAITING_INFORMATION);
            report.setUpdatedAt(now);
            reportRepository.save(report);
            logActivity(report.getId(), sender.getId(), "CLARIFICATION_REQUESTED", null, "AWAITING_INFORMATION",
                    "Requested additional information from resident.");
        } else if (sender.getRole() == Role.RESIDENT && report.getStatus() == ReportStatus.AWAITING_INFORMATION) {
            report.setStatus(report.getAssignedStaffId() != null ? ReportStatus.IN_PROGRESS : ReportStatus.OPEN);
            report.setUpdatedAt(now);
            reportRepository.save(report);
            logActivity(report.getId(), sender.getId(), "RESIDENT_RESPONDED", "AWAITING_INFORMATION", report.getStatus().name(),
                    "Resident replied to clarification request.");
        } else {
            logActivity(report.getId(), sender.getId(), "COMMENT_ADDED", null, null,
                    sender.getFullName() + " posted a message.");
        }

        String preview = saved.getMessage().length() > 110 ? saved.getMessage().substring(0, 110) : saved.getMessage();
        if (sender.getRole() == Role.RESIDENT) {
            if (report.getAssignedStaffId() != null) {
                notifyUser(report.getAssignedStaffId(), report.getId(),
                        "Resident reply on " + report.getReferenceNumber(),
                        sender.getFullName() + ": \"" + preview + "\"");
            }
        } else {
            notifyUser(report.getResidentId(), report.getId(),
                    (isClarification ? "Information requested on " : "New staff update on ") + report.getReferenceNumber(),
                    sender.getFullName() + ": \"" + preview + "\"");
        }

        return mapper.toCommentDto(saved);
    }

    private String generateUniqueReferenceNumber() {
        int year = Year.now().getValue();
        long seq = reportRepository.count() + 1;
        String candidate = String.format("CT-%d-%04d", year, seq);
        while (reportRepository.existsByReferenceNumberIgnoreCase(candidate)) {
            seq++;
            candidate = String.format("CT-%d-%04d", year, seq);
        }
        return candidate;
    }

    private void logActivity(String reportId, String actorId, String action, String oldVal, String newVal, String desc) {
        ActivityLog log = new ActivityLog();
        log.setReportId(reportId);
        log.setPerformedBy(actorId);
        log.setAction(action);
        log.setOldValue(oldVal);
        log.setNewValue(newVal);
        log.setDescription(desc);
        log.setCreatedAt(Instant.now());
        activityLogRepository.save(log);
    }

    private void notifyUser(String userId, String reportId, String title, String message) {
        Notification n = new Notification();
        n.setUserId(userId);
        n.setReportId(reportId);
        n.setTitle(title);
        n.setMessage(message);
        n.setRead(false);
        n.setCreatedAt(Instant.now());
        notificationRepository.save(n);
    }
}
