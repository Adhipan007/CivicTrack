package com.civictrack.repository;

import com.civictrack.document.OtpPurpose;
import com.civictrack.document.OtpRecord;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface OtpRecordRepository extends MongoRepository<OtpRecord, String> {
    List<OtpRecord> findByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(String email, OtpPurpose purpose);
    Optional<OtpRecord> findFirstByEmailIgnoreCaseAndPurposeOrderByCreatedAtDesc(String email, OtpPurpose purpose);
    void deleteByEmailIgnoreCase(String email);
    void deleteByEmailIgnoreCaseAndPurpose(String email, OtpPurpose purpose);
}
