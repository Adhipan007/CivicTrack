import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ProtectedRoute } from './components/ProtectedRoute';
import { LandingPage } from './pages/public/LandingPage';
import { LoginPage } from './pages/public/LoginPage';
import { RegisterPage } from './pages/public/RegisterPage';
import { ForgotPasswordPage } from './pages/public/ForgotPasswordPage';
import { TrackPublicPage } from './pages/public/TrackPublicPage';
import { ResidentDashboard } from './pages/resident/ResidentDashboard';
import { ReportNewPage } from './pages/resident/ReportNewPage';
import { MyReportsPage } from './pages/resident/MyReportsPage';
import { TrackIssuePage } from './pages/resident/TrackIssuePage';
import { StaffDashboard } from './pages/staff/StaffDashboard';
import { StaffReportsPage } from './pages/staff/StaffReportsPage';
import { ActivityLogsView } from './pages/staff/ActivityLogsView';
import { AdminDashboard } from './pages/admin/AdminDashboard';
import { AdminUsersPage } from './pages/admin/AdminUsersPage';
import { AdminCategoriesPage } from './pages/admin/AdminCategoriesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';
import { ReportDetailsPage } from './pages/shared/ReportDetailsPage';
import { NotificationsPage } from './pages/shared/NotificationsPage';
import { ProfilePage } from './pages/shared/ProfilePage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
          <Routes>
          {/* Public routes */}
          <Route path="/" element={<LandingPage />} />
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/track" element={<TrackPublicPage />} />

          {/* Resident routes */}
          <Route
            path="/resident/dashboard"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT']}>
                <ResidentDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resident/report-new"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT', 'ADMIN']}>
                <ReportNewPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resident/reports"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT']}>
                <MyReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/resident/track"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT']}>
                <TrackIssuePage />
              </ProtectedRoute>
            }
          />

          {/* Staff routes */}
          <Route
            path="/staff/dashboard"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/reports"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffReportsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/assigned"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <StaffReportsPage assignedOnly />
              </ProtectedRoute>
            }
          />
          <Route
            path="/staff/activity"
            element={
              <ProtectedRoute allowedRoles={['STAFF', 'ADMIN']}>
                <ActivityLogsView />
              </ProtectedRoute>
            }
          />

          {/* Admin routes */}
          <Route
            path="/admin/dashboard"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminDashboard />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/reports"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <StaffReportsPage adminView />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/users"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/staff"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminUsersPage staffOnly />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/categories"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminCategoriesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <ActivityLogsView adminMode />
              </ProtectedRoute>
            }
          />
          <Route
            path="/admin/settings"
            element={
              <ProtectedRoute allowedRoles={['ADMIN']}>
                <AdminSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Shared authenticated routes */}
          <Route
            path="/reports/:id"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT', 'STAFF', 'ADMIN']}>
                <ReportDetailsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT', 'STAFF', 'ADMIN']}>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/profile"
            element={
              <ProtectedRoute allowedRoles={['RESIDENT', 'STAFF', 'ADMIN']}>
                <ProfilePage />
              </ProtectedRoute>
            }
          />

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
        </BrowserRouter>
      </AuthProvider>
    </ErrorBoundary>
  );
}
