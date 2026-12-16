package com.civictrack.repository;

import com.civictrack.document.Report;
import com.civictrack.document.ReportStatus;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface ReportRepository extends MongoRepository<Report, String> {
    Optional<Report> findByReferenceNumberIgnoreCase(String referenceNumber);
    boolean existsByReferenceNumberIgnoreCase(String referenceNumber);
    Page<Report> findByResidentId(String residentId, Pageable pageable);
    List<Report> findByResidentIdOrderByCreatedAtDesc(String residentId);
    Page<Report> findByAssignedStaffId(String assignedStaffId, Pageable pageable);
    List<Report> findByAssignedStaffId(String assignedStaffId);
    List<Report> findByAssignedStaffIdOrderByUpdatedAtDesc(String assignedStaffId);
    long countByCategoryId(String categoryId);
    long countByStatus(ReportStatus status);
}
