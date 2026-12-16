package com.civictrack.repository;

import com.civictrack.document.ActivityLog;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ActivityLogRepository extends MongoRepository<ActivityLog, String> {
    List<ActivityLog> findByReportIdOrderByCreatedAtDesc(String reportId);
    Page<ActivityLog> findAllByOrderByCreatedAtDesc(Pageable pageable);
    void deleteByReportId(String reportId);
}
