// CivicTrack MongoDB Initialization Script (mongosh)
// Usage: mongosh mongodb://localhost:27017/civictrack database/init-civictrack.js

const civicDb = db.getSiblingDB("civictrack");

const collections = [
  "users",
  "categories",
  "reports",
  "comments",
  "activity_logs",
  "notifications",
  "app_settings",
];

const existing = civicDb.getCollectionNames();
for (const name of collections) {
  if (!existing.includes(name)) {
    civicDb.createCollection(name);
    print(`Created collection: ${name}`);
  }
}

// Indexes aligned with Spring Data MongoDB @Document models
civicDb.users.createIndex({ email: 1 }, { unique: true, name: "idx_users_email_unique" });
civicDb.users.createIndex({ role: 1, accountStatus: 1 }, { name: "idx_users_role_status" });

civicDb.categories.createIndex({ name: 1 }, { unique: true, name: "idx_categories_name_unique" });
civicDb.categories.createIndex({ active: 1 }, { name: "idx_categories_active" });

civicDb.reports.createIndex({ referenceNumber: 1 }, { unique: true, name: "idx_reports_reference_unique" });
civicDb.reports.createIndex({ categoryId: 1 }, { name: "idx_reports_category" });
civicDb.reports.createIndex({ residentId: 1, createdAt: -1 }, { name: "idx_reports_resident_created" });
civicDb.reports.createIndex({ assignedStaffId: 1, status: 1 }, { name: "idx_reports_staff_status" });
civicDb.reports.createIndex({ status: 1, createdAt: -1 }, { name: "idx_reports_status_created" });

civicDb.comments.createIndex({ reportId: 1, createdAt: 1 }, { name: "idx_comments_report_created" });

civicDb.activity_logs.createIndex({ reportId: 1, createdAt: -1 }, { name: "idx_activity_report_created" });
civicDb.activity_logs.createIndex({ createdAt: -1 }, { name: "idx_activity_created" });

civicDb.notifications.createIndex({ userId: 1, createdAt: -1 }, { name: "idx_notifications_user_created" });

// Ensure global operational settings document exists
const now = new Date();
civicDb.app_settings.updateOne(
  { _id: "global" },
  {
    $setOnInsert: {
      municipalityName: "City of Oakridge Public Works",
      defaultSlaDays: 7,
      highSlaDays: 3,
      urgentSlaDays: 1,
      allowPublicTracking: true,
      maxImagesPerReport: 4,
      updatedAt: now,
    },
  },
  { upsert: true }
);

// Seed default issue categories if collection is empty
if (civicDb.categories.countDocuments({}) === 0) {
  civicDb.categories.insertMany([
    {
      name: "Road & Pavement Damage",
      description: "Potholes, cracked asphalt, sunken manholes, and damaged crosswalk markings.",
      active: true,
      createdAt: now,
    },
    {
      name: "Streetlights & Signals",
      description: "Flickering or dark municipal streetlights, damaged traffic signal heads, and crosswalk beacons.",
      active: true,
      createdAt: now,
    },
    {
      name: "Water & Drainage",
      description: "Water main leaks, clogged storm drains, standing water, and broken fire hydrants.",
      active: true,
      createdAt: now,
    },
    {
      name: "Waste & Sanitation",
      description: "Illegal dumping, overflowing public receptacles, and missed municipal debris pickup.",
      active: true,
      createdAt: now,
    },
    {
      name: "Parks & Sidewalks",
      description: "Fallen tree limbs, uplifted sidewalk slabs, and damaged park benches or trails.",
      active: true,
      createdAt: now,
    },
    {
      name: "Traffic & Street Signage",
      description: "Missing stop signs, faded speed limit signs, and obstructed intersection visibility.",
      active: true,
      createdAt: now,
    },
  ]);
  print("Seeded default CivicTrack issue categories.");
}

print("CivicTrack MongoDB initialization complete.");
