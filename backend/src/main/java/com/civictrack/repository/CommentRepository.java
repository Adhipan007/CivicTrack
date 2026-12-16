package com.civictrack.repository;

import com.civictrack.document.Comment;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface CommentRepository extends MongoRepository<Comment, String> {
    List<Comment> findByReportIdOrderByCreatedAtAsc(String reportId);
    void deleteByReportId(String reportId);
}
