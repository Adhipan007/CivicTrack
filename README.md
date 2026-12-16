# CivicTrack — Community Issue Reporting & Resolution Platform

CivicTrack is a community issue reporting and resolution platform connecting residents, municipal staff, and administrators.

## Technology Stack

- **Frontend (`frontend/`)**: React 19, Vite, TypeScript, Tailwind CSS v4, Axios, React Router DOM, Lucide React
- **Backend (`backend/`)**: Java 21, Spring Boot 3.4.2, Spring Web, Spring Security, Spring Data MongoDB, JJWT 0.12.6, Jakarta Bean Validation, Maven
- **Database (`database/`)**: MongoDB 7+ (or MongoDB Atlas) with MongoDB Compass

## Project Structure

- `frontend/` — React SPA (`src/`, `vite.config.ts`, `tsconfig.json`, `package.json`, `.env.example`)
- `backend/` — Active Spring Boot + MongoDB REST API (`pom.xml`, `controller/`, `service/`, `repository/`, `document/`, `dto/`, `mapper/`, `security/`, `config/`, `exception/`, `validation/`, `src/test/`)
- `database/` — MongoDB setup instructions (`README.md`) and `mongosh` initialization/index script (`init-civictrack.js`)
- `docs/` — API documentation, role permission matrix, MongoDB design, and testing guide
- `legacy/express-server/` — Archived Express prototype preserved for reference (inactive; does not run or handle traffic)

## Running Locally

### 1. Start MongoDB (`database/`)

Ensure MongoDB is running locally on `mongodb://localhost:27017/civictrack` (or configure MongoDB Atlas URI). Optionally run the index/seed script:

```bash
mongosh mongodb://localhost:27017/civictrack database/init-civictrack.js
```

### 2. Start Spring Boot Backend (`backend/`)

Requires **Java 21** and **Maven 3.9+**.

```bash
cp backend/.env.example backend/.env
cd backend
mvn spring-boot:run
```

The API listens on `http://localhost:8080` (`/api/*` and `/uploads/*`).

### 3. Start React + Vite Frontend (`frontend/`)

```bash
cd frontend
npm install
npm run dev
```

Open `http://localhost:3000`. Vite automatically proxies `/api` and `/uploads` requests to `http://localhost:8080` (configurable via `frontend/.env`).

## Seeded Demo Credentials (Spring Boot `DataSeeder`)

- **Resident**: `elena.vance@civictrack.local` / `Resident123!`
- **Staff**: `sarah.chen@civictrack.gov` / `Staff123!`
- **Admin**: `admin@civictrack.gov` / `Admin123!`
