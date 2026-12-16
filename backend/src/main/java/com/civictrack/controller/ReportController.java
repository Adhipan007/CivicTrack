package com.civictrack.controller;

import com.civictrack.document.Report;
import com.civictrack.document.ReportStatus;
import com.civictrack.document.Role;
import com.civictrack.document.User;
import com.civictrack.dto.ApiResponse;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.exception.BusinessRuleException;
import com.civictrack.exception.ResourceNotFoundException;
import com.civictrack.exception.UnauthorizedAccessException;
import com.civictrack.mapper.CivicMapper;
import com.civictrack.repository.ActivityLogRepository;
import com.civictrack.repository.CommentRepository;
import com.civictrack.repository.ReportRepository;
import com.civictrack.service.ReportService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.time.Instant;
import java.util.List;

@RestController
@RequestMapping("/api/reports")
public class ReportController {

    private final ReportService reportService;
    private final ReportRepository reportRepository;
    private final CommentRepository commentRepository;
    private final ActivityLogRepository activityLogRepository;
    private final CivicMapper mapper;

    public ReportController(
            ReportService reportService,
            ReportRepository reportRepository,
            CommentRepository commentRepository,
            ActivityLogRepository activityLogRepository,
            CivicMapper mapper
    ) {
        this.reportService = reportService;
        this.reportRepository = reportRepository;
        this.commentRepository = commentRepository;
        this.activityLogRepository = activityLogRepository;
        this.mapper = mapper;
    }

    @PostMapping(consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ApiResponse<ReportDto>> createMultipart(
            @AuthenticationPrincipal User caller,
            @RequestParam String title,
            @RequestParam String description,
            @RequestParam String categoryId,
            @RequestParam String location,
            @RequestParam(required = false) Double latitude,
            @RequestParam(required = false) Double longitude,
            @RequestParam(required = false) List<MultipartFile> images
    ) {
        ReportDto dto = reportService.createReport(caller, title, description, categoryId, location, latitude, longitude, images);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Report submitted.", dto));
    }

    @PostMapping(consumes = MediaType.APPLICATION_JSON_VALUE)
    public ResponseEntity<ApiResponse<ReportDto>> createJson(
            @AuthenticationPrincipal User caller,
            @Valid @RequestBody ReportCreateJsonRequest req
    ) {
        ReportDto dto = reportService.createReport(
                caller, req.title(), req.description(), req.categoryId(), req.location(),
                req.latitude(), req.longitude(), null
        );
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Report submitted.", dto));
    }

    @GetMapping("/my")
    public ResponseEntity<ApiResponse<PagedResponse<ReportDto>>> myReports(
            @AuthenticationPrincipal User caller,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String categoryId,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "10") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                reportService.listMyReports(caller, search, status, categoryId, page, size, sortBy, sortDir)
        ));
    }

    @GetMapping
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<PagedResponse<ReportDto>>> allReports(
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) String assignedStaffId,
            @RequestParam(required = false) Boolean overdue,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "createdAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                reportService.listAllReports(search, status, priority, categoryId, assignedStaffId, overdue, page, size, sortBy, sortDir)
        ));
    }

    @GetMapping("/assigned")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<PagedResponse<ReportDto>>> assignedToMe(
            @AuthenticationPrincipal User caller,
            @RequestParam(required = false) String search,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String priority,
            @RequestParam(required = false) String categoryId,
            @RequestParam(required = false) Boolean overdue,
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "12") int size,
            @RequestParam(defaultValue = "updatedAt") String sortBy,
            @RequestParam(defaultValue = "desc") String sortDir
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                reportService.listAssignedReports(caller, search, status, priority, categoryId, overdue, page, size, sortBy, sortDir)
        ));
    }

    @GetMapping("/track/{referenceNumber}")
    public ResponseEntity<ApiResponse<java.util.Map<String, Object>>> trackByRef(@PathVariable String referenceNumber) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.trackPublicByReference(referenceNumber)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<ReportDto>> getById(@PathVariable String id, @AuthenticationPrincipal User caller) {
        return ResponseEntity.ok(ApiResponse.ok(reportService.getReportForUser(id, caller)));
    }

    @PutMapping("/{id}")
    public ResponseEntity<ApiResponse<ReportDto>> updateReport(
            @PathVariable String id,
            @Valid @RequestBody ReportUpdateRequest req,
            @AuthenticationPrincipal User caller
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Report updated.", reportService.updateReport(id, req, caller)));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteReport(@PathVariable String id, @AuthenticationPrincipal User caller) {
        Report r = reportRepository.findById(id).orElseThrow(() -> new ResourceNotFoundException("Report not found."));
        if (caller.getRole() == Role.STAFF) {
            throw new UnauthorizedAccessException("Staff cannot delete citizen reports.");
        }
        if (caller.getRole() == Role.RESIDENT && (!r.getResidentId().equals(caller.getId()) || r.getStatus() != ReportStatus.OPEN)) {
            throw new BusinessRuleException("Only your own OPEN reports can be deleted.", HttpStatus.FORBIDDEN);
        }
        commentRepository.deleteByReportId(id);
        activityLogRepository.deleteByReportId(id);
        reportRepository.delete(r);
        return ResponseEntity.ok(ApiResponse.ok("Report deleted.", null));
    }

    @PutMapping("/{id}/assign")
    @PreAuthorize("hasRole('ADMIN')")
    public ResponseEntity<ApiResponse<ReportDto>> assign(
            @PathVariable String id,
            @Valid @RequestBody AssignRequest req,
            @AuthenticationPrincipal User caller
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Assigned.", reportService.assignStaff(id, req.assignedStaffId(), caller)));
    }

    @PutMapping("/{id}/priority")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<ReportDto>> priority(
            @PathVariable String id,
            @Valid @RequestBody PriorityRequest req,
            @AuthenticationPrincipal User caller
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Priority updated.", reportService.updatePriority(id, req.priority(), caller)));
    }

    @PutMapping("/{id}/status")
    @PreAuthorize("hasAnyRole('STAFF', 'ADMIN')")
    public ResponseEntity<ApiResponse<ReportDto>> status(
            @PathVariable String id,
            @Valid @RequestBody StatusRequest req,
            @AuthenticationPrincipal User caller
    ) {
        return ResponseEntity.ok(ApiResponse.ok("Status updated.", reportService.updateStatus(id, req.status(), req.note(), caller)));
    }

    @GetMapping("/{id}/comments")
    public ResponseEntity<ApiResponse<List<CommentDto>>> comments(@PathVariable String id, @AuthenticationPrincipal User caller) {
        reportService.getReportForUser(id, caller);
        var list = commentRepository.findByReportIdOrderByCreatedAtAsc(id).stream().map(mapper::toCommentDto).toList();
        return ResponseEntity.ok(ApiResponse.ok(list));
    }

    @PostMapping("/{id}/comments")
    public ResponseEntity<ApiResponse<CommentDto>> addComment(
            @PathVariable String id,
            @Valid @RequestBody CommentRequest req,
            @AuthenticationPrincipal User caller
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Comment posted.", reportService.addComment(id, req, caller)));
    }

    @GetMapping("/{id}/history")
    public ResponseEntity<ApiResponse<List<ActivityLogDto>>> history(@PathVariable String id, @AuthenticationPrincipal User caller) {
        reportService.getReportForUser(id, caller);
        var list = activityLogRepository.findByReportIdOrderByCreatedAtDesc(id).stream().map(mapper::toActivityLogDto).toList();
        return ResponseEntity.ok(ApiResponse.ok(list));
    }
}
