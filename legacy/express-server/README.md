# Archived Duplicate Express Server (Inactive)

This directory preserves the original Node.js / Express prototype (`server.ts` and `server/`) so no existing source code is lost.

- **Status**: **Deactivated / Not Used at Runtime**
- **Active Backend**: `backend/` (Java 21 + Spring Boot 3.4.2)
- **Active Database**: `database/` (MongoDB)

All authentication, role-based access control, report workflows, file uploads, notifications, and dashboards are served by the Spring Boot + MongoDB backend on port `8080`, and the React + Vite frontend (`frontend/`) proxies `/api` and `/uploads` directly to Spring Boot.
