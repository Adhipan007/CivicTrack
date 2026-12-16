package com.civictrack.mapper;

import com.civictrack.document.*;
import com.civictrack.dto.CivicDtos.*;
import com.civictrack.repository.CategoryRepository;
import com.civictrack.repository.ReportRepository;
import com.civictrack.repository.UserRepository;
import org.springframework.stereotype.Component;

@Component
public class CivicMapper {

    private final CategoryRepository categoryRepository;
    private final UserRepository userRepository;
    private final ReportRepository reportRepository;

    public CivicMapper(CategoryRepository categoryRepository, UserRepository userRepository, ReportRepository reportRepository) {
        this.categoryRepository = categoryRepository;
        this.userRepository = userRepository;
        this.reportRepository = reportRepository;
    }

    public UserDto toUserDto(User u) {
        return new UserDto(
                u.getId(), u.getFullName(), u.getEmail(), u.getPhone(),
                u.getRole(), u.getAccountStatus(), u.getCreatedAt(), u.getUpdatedAt()
        );
    }

    public CategoryDto toCategoryDto(Category c) {
        return new CategoryDto(c.getId(), c.getName(), c.getDescription(), c.isActive(), c.getCreatedAt());
    }

    public ReportDto toReportDto(Report r) {
        String categoryName = r.getCategoryId() != null
                ? categoryRepository.findById(r.getCategoryId()).map(Category::getName).orElse("General")
                : "General";
        String residentName = r.getResidentId() != null
                ? userRepository.findById(r.getResidentId()).map(User::getFullName).orElse("Former Resident")
                : "Former Resident";
        String staffName = r.getAssignedStaffId() != null
                ? userRepository.findById(r.getAssignedStaffId()).map(User::getFullName).orElse(null)
                : null;

        return new ReportDto(
                r.getId(), r.getReferenceNumber(), r.getTitle(), r.getDescription(),
                r.getCategoryId(), categoryName, r.getLocation(), r.getLatitude(), r.getLongitude(),
                r.getImageUrls(), r.getResidentId(), residentName, r.getAssignedStaffId(), staffName,
                r.getPriority(), r.getStatus(), r.getDueDate(), r.isOverdue(),
                r.getCreatedAt(), r.getUpdatedAt(), r.getResolvedAt()
        );
    }

    public CommentDto toCommentDto(Comment c) {
        String senderName = c.getSenderId() != null
                ? userRepository.findById(c.getSenderId()).map(User::getFullName).orElse("Former User")
                : "Former User";
        return new CommentDto(
                c.getId(), c.getReportId(), c.getSenderId(), senderName,
                c.getSenderRole(), c.getMessage(), c.isClarificationRequest(), c.getCreatedAt()
        );
    }

    public ActivityLogDto toActivityLogDto(ActivityLog a) {
        String actorName = a.getPerformedBy() != null
                ? userRepository.findById(a.getPerformedBy()).map(User::getFullName).orElse("System")
                : "System";
        String ref = a.getReportId() != null
                ? reportRepository.findById(a.getReportId()).map(Report::getReferenceNumber).orElse(a.getReportId())
                : "";
        return new ActivityLogDto(
                a.getId(), a.getReportId(), ref, a.getPerformedBy(), actorName,
                a.getAction(), a.getOldValue(), a.getNewValue(), a.getDescription(), a.getCreatedAt()
        );
    }

    public NotificationDto toNotificationDto(Notification n) {
        return new NotificationDto(
                n.getId(), n.getUserId(), n.getReportId(), n.getTitle(), n.getMessage(), n.isRead(), n.getCreatedAt()
        );
    }
}
