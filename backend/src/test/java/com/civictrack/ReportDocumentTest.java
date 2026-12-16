package com.civictrack;

import com.civictrack.document.Report;
import com.civictrack.document.ReportStatus;
import org.junit.jupiter.api.Test;

import java.time.Instant;
import java.time.temporal.ChronoUnit;

import static org.junit.jupiter.api.Assertions.*;

class ReportDocumentTest {

    @Test
    void openReportPastDueDateIsOverdue() {
        Report report = new Report();
        report.setStatus(ReportStatus.OPEN);
        report.setDueDate(Instant.now().minus(1, ChronoUnit.DAYS));
        assertTrue(report.isOverdue());
    }

    @Test
    void resolvedReportPastDueDateIsNotOverdue() {
        Report report = new Report();
        report.setStatus(ReportStatus.RESOLVED);
        report.setDueDate(Instant.now().minus(2, ChronoUnit.DAYS));
        assertFalse(report.isOverdue());
    }
}
