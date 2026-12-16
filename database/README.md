# CivicTrack MongoDB Database Setup

CivicTrack uses **MongoDB** as its single persistent database, connected directly by the Spring Boot backend (`backend/`) via Spring Data MongoDB.

## Database Overview

- **Database name**: `civictrack`
- **Default local connection URI**: `mongodb://localhost:27017/civictrack`
- **Collections**:
  - `users` — Resident, Staff, and Admin accounts (BCrypt password hashes; unique `email` index)
  - `categories` — Issue categories managed by Administrators (unique `name` index)
  - `reports` — Submitted community reports, locations, photo paths, SLAs, and assignment references (unique `referenceNumber` index; indexed `categoryId`, `residentId`, `assignedStaffId`, `status`, `createdAt`)
  - `comments` — Two-way resident/staff comments and clarification requests (indexed `reportId`)
  - `activity_logs` — Audit timeline for report creation, assignments, priorities, status updates, and edits (indexed `reportId`, `createdAt`)
  - `notifications` — User alerts for assignments, updates, and clarification requests (indexed `userId`)
  - `app_settings` — Municipal SLA and photo-limit configuration document (`_id: "global"`)

## Setup Instructions

### 1. Start MongoDB
- **Local MongoDB Community (macOS / Linux / Windows)**: Start the `mongod` service on port `27017`.
- **Docker**:
  ```bash
  docker run -d --name civictrack-mongo -p 27017:27017 mongo:7
  ```
- **MongoDB Atlas**: Create a cluster, copy the SRV connection string (`mongodb+srv://...`), and set `MONGODB_URI` in `backend/.env`.

### 2. Initialize Collections and Indexes (`mongosh`)
Spring Boot (`spring.data.mongodb.auto-index-creation=true`) and `DataSeeder.java` automatically create indexes and baseline records on startup. You can also run the provided MongoDB shell script ahead of time or inspect indexes directly:

```bash
mongosh mongodb://localhost:27017/civictrack database/init-civictrack.js
```

### 3. Manage Data with MongoDB Compass
1. Open **MongoDB Compass**.
2. Connect using `mongodb://localhost:27017/civictrack` (or your Atlas URI).
3. Browse the `civictrack` database to inspect `users`, `categories`, `reports`, `comments`, `activity_logs`, `notifications`, and `app_settings`.

### 4. Configure Spring Boot Connection
In `backend/.env` (copied from `backend/.env.example`):

```env
MONGODB_URI=mongodb://localhost:27017/civictrack
```
