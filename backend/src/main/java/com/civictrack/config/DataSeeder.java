package com.civictrack.config;

import com.civictrack.document.*;
import com.civictrack.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.time.Instant;
import java.time.temporal.ChronoUnit;
import java.util.List;

@Configuration
public class DataSeeder {

    @Bean
    public CommandLineRunner seedCivicTrackData(
            UserRepository userRepo,
            CategoryRepository catRepo,
            ReportRepository reportRepo,
            ActivityLogRepository activityLogRepo,
            AppSettingsRepository settingsRepo,
            PasswordEncoder passwordEncoder
    ) {
        return args -> {
            Instant now = Instant.now();

            if (catRepo.count() == 0) {
                record CatSeed(String name, String description) {}
                List<CatSeed> seeds = List.of(
                        new CatSeed("Road & Pavement Damage", "Potholes, cracked asphalt, sunken manholes, and damaged crosswalk markings."),
                        new CatSeed("Streetlights & Signals", "Flickering or dark municipal streetlights, damaged traffic signal heads, and crosswalk beacons."),
                        new CatSeed("Water & Drainage", "Water main leaks, clogged storm drains, standing water, and broken fire hydrants."),
                        new CatSeed("Waste & Sanitation", "Illegal dumping, overflowing public receptacles, and missed municipal debris pickup."),
                        new CatSeed("Parks & Sidewalks", "Fallen tree limbs, uplifted sidewalk slabs, and damaged park benches or trails."),
                        new CatSeed("Traffic & Street Signage", "Missing stop signs, faded speed limit signs, and obstructed intersection visibility.")
                );
                for (CatSeed seed : seeds) {
                    Category c = new Category();
                    c.setName(seed.name());
                    c.setDescription(seed.description());
                    c.setActive(true);
                    c.setCreatedAt(now);
                    catRepo.save(c);
                }
            }

            if (!settingsRepo.existsById("global")) {
                AppSettings s = new AppSettings();
                s.setId("global");
                s.setMunicipalityName("City of Oakridge Public Works");
                s.setDefaultSlaDays(7);
                s.setHighSlaDays(3);
                s.setUrgentSlaDays(1);
                s.setAllowPublicTracking(true);
                s.setMaxImagesPerReport(4);
                s.setUpdatedAt(now);
                settingsRepo.save(s);
            }

            if (userRepo.count() == 0) {
                User admin = new User();
                admin.setFullName("Claire Morales");
                admin.setEmail("admin@civictrack.gov");
                admin.setPassword(passwordEncoder.encode("Admin123!"));
                admin.setPhone("(555) 201-4400");
                admin.setRole(Role.ADMIN);
                admin.setAccountStatus(AccountStatus.ACTIVE);
                admin.setCreatedAt(now.minus(30, ChronoUnit.DAYS));
                admin.setUpdatedAt(now);
                userRepo.save(admin);

                User staff = new User();
                staff.setFullName("Sarah Chen");
                staff.setEmail("sarah.chen@civictrack.gov");
                staff.setPassword(passwordEncoder.encode("Staff123!"));
                staff.setPhone("(555) 201-4412");
                staff.setRole(Role.STAFF);
                staff.setAccountStatus(AccountStatus.ACTIVE);
                staff.setCreatedAt(now.minus(28, ChronoUnit.DAYS));
                staff.setUpdatedAt(now);
                userRepo.save(staff);

                User staffTwo = new User();
                staffTwo.setFullName("David Okafor");
                staffTwo.setEmail("david.okafor@civictrack.gov");
                staffTwo.setPassword(passwordEncoder.encode("Staff123!"));
                staffTwo.setPhone("(555) 201-4418");
                staffTwo.setRole(Role.STAFF);
                staffTwo.setAccountStatus(AccountStatus.ACTIVE);
                staffTwo.setCreatedAt(now.minus(25, ChronoUnit.DAYS));
                staffTwo.setUpdatedAt(now);
                userRepo.save(staffTwo);

                User resident = new User();
                resident.setFullName("Elena Vance");
                resident.setEmail("elena.vance@civictrack.local");
                resident.setPassword(passwordEncoder.encode("Resident123!"));
                resident.setPhone("(555) 390-8124");
                resident.setRole(Role.RESIDENT);
                resident.setAccountStatus(AccountStatus.ACTIVE);
                resident.setCreatedAt(now.minus(20, ChronoUnit.DAYS));
                resident.setUpdatedAt(now);
                userRepo.save(resident);
            }

            if (reportRepo.count() == 0) {
                User resident = userRepo.findByEmailIgnoreCase("elena.vance@civictrack.local").orElse(null);
                User staff = userRepo.findByEmailIgnoreCase("sarah.chen@civictrack.gov").orElse(null);
                Category roads = catRepo.findByNameIgnoreCase("Road & Pavement Damage").orElse(null);
                Category lighting = catRepo.findByNameIgnoreCase("Streetlights & Signals").orElse(null);

                if (resident != null && roads != null && lighting != null) {
                    Report r1 = new Report();
                    r1.setReferenceNumber("CT-2026-0001");
                    r1.setTitle("Deep pothole near Main St & 4th Ave crosswalk");
                    r1.setDescription("A wide asphalt pothole roughly 2 feet across has opened in the westbound lane right before the crosswalk, causing vehicles to swerve toward the bike lane.");
                    r1.setCategoryId(roads.getId());
                    r1.setLocation("Main St & 4th Ave Intersection, Midtown");
                    r1.setLatitude(45.5231);
                    r1.setLongitude(-122.6765);
                    r1.setImageUrls(List.of("/src/assets/images/issue_road_repair_1796896533311.jpg"));
                    r1.setResidentId(resident.getId());
                    r1.setAssignedStaffId(staff != null ? staff.getId() : null);
                    r1.setPriority(ReportPriority.HIGH);
                    r1.setStatus(ReportStatus.IN_PROGRESS);
                    r1.setDueDate(now.plus(2, ChronoUnit.DAYS));
                    r1.setCreatedAt(now.minus(5, ChronoUnit.DAYS));
                    r1.setUpdatedAt(now.minus(1, ChronoUnit.DAYS));
                    Report saved1 = reportRepo.save(r1);

                    ActivityLog a1 = new ActivityLog();
                    a1.setReportId(saved1.getId());
                    a1.setPerformedBy(resident.getId());
                    a1.setAction("REPORT_CREATED");
                    a1.setNewValue("OPEN");
                    a1.setDescription("Submitted issue CT-2026-0001 in Road & Pavement Damage.");
                    a1.setCreatedAt(now.minus(5, ChronoUnit.DAYS));
                    activityLogRepo.save(a1);

                    if (staff != null) {
                        ActivityLog a2 = new ActivityLog();
                        a2.setReportId(saved1.getId());
                        a2.setPerformedBy(staff.getId());
                        a2.setAction("STATUS_CHANGED");
                        a2.setOldValue("ASSIGNED");
                        a2.setNewValue("IN_PROGRESS");
                        a2.setDescription("Asphalt repair crew dispatched with temporary lane markings.");
                        a2.setCreatedAt(now.minus(1, ChronoUnit.DAYS));
                        activityLogRepo.save(a2);
                    }

                    Report r2 = new Report();
                    r2.setReferenceNumber("CT-2026-0002");
                    r2.setTitle("Two park trail streetlights out along Cedar Creek Path");
                    r2.setDescription("Light poles #14 and #15 along the paved pedestrian trail behind Cedar Creek Park remain dark after dusk, creating a long unlit stretch.");
                    r2.setCategoryId(lighting.getId());
                    r2.setLocation("Cedar Creek Trail, North Entrance near Elm St");
                    r2.setLatitude(45.5284);
                    r2.setLongitude(-122.6812);
                    r2.setImageUrls(List.of("/src/assets/images/issue_streetlight_park_1796896532925.jpg"));
                    r2.setResidentId(resident.getId());
                    r2.setAssignedStaffId(staff != null ? staff.getId() : null);
                    r2.setPriority(ReportPriority.MEDIUM);
                    r2.setStatus(ReportStatus.RESOLVED);
                    r2.setDueDate(now.plus(3, ChronoUnit.DAYS));
                    r2.setCreatedAt(now.minus(6, ChronoUnit.DAYS));
                    r2.setUpdatedAt(now.minus(12, ChronoUnit.HOURS));
                    r2.setResolvedAt(now.minus(12, ChronoUnit.HOURS));
                    Report saved2 = reportRepo.save(r2);

                    ActivityLog a3 = new ActivityLog();
                    a3.setReportId(saved2.getId());
                    a3.setPerformedBy(resident.getId());
                    a3.setAction("REPORT_CREATED");
                    a3.setNewValue("OPEN");
                    a3.setDescription("Submitted issue CT-2026-0002 in Streetlights & Signals.");
                    a3.setCreatedAt(now.minus(6, ChronoUnit.DAYS));
                    activityLogRepo.save(a3);
                }
            }
        };
    }
}
