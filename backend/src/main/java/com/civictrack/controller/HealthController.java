package com.civictrack.controller;

import com.civictrack.dto.ApiResponse;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;
import java.util.Map;

@RestController
@RequestMapping("/api")
public class HealthController {

    @GetMapping("/health")
    public ResponseEntity<ApiResponse<Map<String, Object>>> health() {
        return ResponseEntity.ok(ApiResponse.ok(
                "CivicTrack API is healthy.",
                Map.of(
                        "status", "UP",
                        "service", "CivicTrack Spring Boot API",
                        "database", "MongoDB",
                        "timestamp", Instant.now().toString()
                )
        ));
    }
}
