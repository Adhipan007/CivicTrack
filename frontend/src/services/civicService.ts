import {
  ActivityLogDTO,
  AdminDashboardPayload,
  AppSettingsDTO,
  CategoryDTO,
  CommentDTO,
  NotificationDTO,
  PagedResponse,
  ReportDTO,
  ReportPriority,
  ReportStatus,
  ResidentDashboardPayload,
  StaffDashboardPayload,
  UserDTO,
  UserRole,
  normalizeAdminDashboard,
  normalizePagedResponse,
  normalizeResidentDashboard,
  normalizeStaffDashboard,
} from '../shared/civicDomain';
import { api } from './api';

export interface AuthResponseData {
  token: string;
  user: UserDTO;
}

export interface LoginChallengeData {
  otpRequired: boolean;
  challengeToken: string;
  maskedEmail: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

export interface ForgotPasswordResponseData {
  message: string;
  expiresInSeconds: number;
  resendCooldownSeconds: number;
}

export interface VerifyResetOtpResponseData {
  resetToken: string;
  expiresInSeconds: number;
}

export type ResidentDashboardData = ResidentDashboardPayload;
export type StaffDashboardData = StaffDashboardPayload;
export type AdminDashboardData = AdminDashboardPayload;

export interface PublicTrackResult {
  id: string;
  referenceNumber: string;
  title: string;
  categoryName: string;
  location: string;
  status: ReportStatus;
  priority: ReportPriority;
  overdue: boolean;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
  assignedStaffName: string | null;
  history: ActivityLogDTO[];
}

export const authService = {
  async register(payload: { fullName: string; email: string; password: string; phone?: string }): Promise<UserDTO> {
    const res = await api.post<{ data: UserDTO }>('/auth/register', payload);
    return res.data.data;
  },
  async login(payload: { email: string; password: string }): Promise<LoginChallengeData> {
    const res = await api.post<{ data: LoginChallengeData }>('/auth/login', payload);
    return res.data.data;
  },
  async verifyLoginOtp(payload: { email: string; challengeToken: string; otp: string }): Promise<AuthResponseData> {
    const res = await api.post<{ data: AuthResponseData }>('/auth/login/verify-otp', payload);
    return res.data.data;
  },
  async resendLoginOtp(payload: { email: string; challengeToken: string }): Promise<LoginChallengeData> {
    const res = await api.post<{ data: LoginChallengeData }>('/auth/login/resend-otp', payload);
    return res.data.data;
  },
  async requestPasswordResetOtp(email: string): Promise<ForgotPasswordResponseData> {
    const res = await api.post<{ data: ForgotPasswordResponseData }>('/auth/forgot-password/request-otp', { email });
    return res.data.data;
  },
  async verifyPasswordResetOtp(payload: { email: string; otp: string }): Promise<VerifyResetOtpResponseData> {
    const res = await api.post<{ data: VerifyResetOtpResponseData }>('/auth/forgot-password/verify-otp', payload);
    return res.data.data;
  },
  async resetPassword(payload: {
    email: string;
    resetToken: string;
    newPassword: string;
    confirmPassword: string;
  }): Promise<void> {
    await api.post('/auth/forgot-password/reset', payload);
  },
  async logout() {
    await api.post('/auth/logout');
  },
  async me() {
    const res = await api.get<{ data: AuthResponseData }>('/auth/me');
    return res.data.data;
  },
  async session() {
    const res = await api.get<{ data: AuthResponseData | null }>('/auth/session');
    return res.data.data ?? null;
  },
  async updateProfile(payload: {
    fullName: string;
    phone: string;
    currentPassword?: string;
    newPassword?: string;
  }) {
    const res = await api.put<{ data: UserDTO }>('/auth/profile', payload);
    return res.data.data;
  },
};

export const categoryService = {
  async list(onlyActive = false) {
    const res = await api.get<{ data: CategoryDTO[] }>('/categories', {
      params: onlyActive ? { active: true } : undefined,
    });
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },
  async create(payload: { name: string; description: string; active: boolean }) {
    const res = await api.post<{ data: CategoryDTO }>('/categories', payload);
    return res.data.data;
  },
  async update(id: string, payload: { name: string; description: string; active: boolean }) {
    const res = await api.put<{ data: CategoryDTO }>(`/categories/${id}`, payload);
    return res.data.data;
  },
  async remove(id: string) {
    await api.delete(`/categories/${id}`);
  },
};

export const userService = {
  async list(params?: { role?: string; status?: string; search?: string; page?: number; size?: number }) {
    const res = await api.get<{ data: PagedResponse<UserDTO> }>('/users', { params });
    return normalizePagedResponse<UserDTO>(res.data?.data);
  },
  async createStaff(payload: {
    fullName: string;
    email: string;
    password: string;
    phone?: string;
    role: UserRole;
  }) {
    const res = await api.post<{ data: UserDTO }>('/users/staff', payload);
    return res.data.data;
  },
  async update(id: string, payload: { fullName: string; phone: string; role: UserRole }) {
    const res = await api.put<{ data: UserDTO }>(`/users/${id}`, payload);
    return res.data.data;
  },
  async updateStatus(id: string, accountStatus: 'ACTIVE' | 'INACTIVE') {
    const res = await api.put<{ data: UserDTO }>(`/users/${id}/status`, { accountStatus });
    return res.data.data;
  },
  async remove(id: string) {
    await api.delete(`/users/${id}`);
  },
};

export const reportService = {
  async create(formData: FormData) {
    const res = await api.post<{ data: ReportDTO }>('/reports', formData, {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return res.data.data;
  },
  async listMy(params?: {
    search?: string;
    status?: string;
    categoryId?: string;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }) {
    const res = await api.get<{ data: PagedResponse<ReportDTO> }>('/reports/my', { params });
    return normalizePagedResponse<ReportDTO>(res.data?.data);
  },
  async listAll(params?: {
    search?: string;
    status?: string;
    priority?: string;
    categoryId?: string;
    assignedStaffId?: string;
    overdue?: boolean;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }) {
    const res = await api.get<{ data: PagedResponse<ReportDTO> }>('/reports', { params });
    return normalizePagedResponse<ReportDTO>(res.data?.data);
  },
  async listAssigned(params?: {
    search?: string;
    status?: string;
    priority?: string;
    categoryId?: string;
    overdue?: boolean;
    page?: number;
    size?: number;
    sortBy?: string;
    sortDir?: 'asc' | 'desc';
  }) {
    const res = await api.get<{ data: PagedResponse<ReportDTO> }>('/reports/assigned', { params });
    return normalizePagedResponse<ReportDTO>(res.data?.data);
  },
  async getById(id: string) {
    const res = await api.get<{ data: ReportDTO }>(`/reports/${id}`);
    const data = res.data.data;
    return {
      ...data,
      imageUrls: Array.isArray(data.imageUrls) ? data.imageUrls : [],
    };
  },
  async trackByReference(referenceNumber: string) {
    const res = await api.get<{ data: PublicTrackResult }>(
      `/reports/track/${encodeURIComponent(referenceNumber.trim())}`
    );
    const data = res.data.data;
    return {
      ...data,
      history: Array.isArray(data?.history) ? data.history : [],
    };
  },
  async update(
    id: string,
    payload: { title: string; description: string; categoryId: string; location: string }
  ) {
    const res = await api.put<{ data: ReportDTO }>(`/reports/${id}`, payload);
    return res.data.data;
  },
  async remove(id: string) {
    await api.delete(`/reports/${id}`);
  },
  async assign(id: string, assignedStaffId: string) {
    const res = await api.put<{ data: ReportDTO }>(`/reports/${id}/assign`, { assignedStaffId });
    return res.data.data;
  },
  async updatePriority(id: string, priority: ReportPriority) {
    const res = await api.put<{ data: ReportDTO }>(`/reports/${id}/priority`, { priority });
    return res.data.data;
  },
  async updateStatus(id: string, status: ReportStatus, note?: string) {
    const res = await api.put<{ data: ReportDTO }>(`/reports/${id}/status`, { status, note });
    return res.data.data;
  },
  async getComments(id: string) {
    const res = await api.get<{ data: CommentDTO[] }>(`/reports/${id}/comments`);
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },
  async addComment(id: string, payload: { message: string; requestInformation?: boolean }) {
    const res = await api.post<{ data: CommentDTO }>(`/reports/${id}/comments`, payload);
    return res.data.data;
  },
  async getHistory(id: string) {
    const res = await api.get<{ data: ActivityLogDTO[] }>(`/reports/${id}/history`);
    return Array.isArray(res.data?.data) ? res.data.data : [];
  },
};

export const notificationService = {
  async list() {
    const res = await api.get<{
      data: { notifications: NotificationDTO[]; unreadCount: number };
    }>('/notifications');
    const raw = res.data?.data;
    const notifications = Array.isArray(raw?.notifications) ? raw.notifications : [];
    const unreadCount = Number.isFinite(Number(raw?.unreadCount)) ? Number(raw.unreadCount) : 0;
    return { notifications, unreadCount };
  },
  async markRead(id: string) {
    const res = await api.put<{ data: NotificationDTO }>(`/notifications/${id}/read`);
    return res.data.data;
  },
  async markAllRead() {
    await api.put('/notifications/read-all');
  },
};

export const dashboardService = {
  async resident() {
    const res = await api.get<{ data: ResidentDashboardData }>('/dashboard/resident');
    return normalizeResidentDashboard(res.data?.data);
  },
  async staff() {
    const res = await api.get<{ data: StaffDashboardData }>('/dashboard/staff');
    return normalizeStaffDashboard(res.data?.data);
  },
  async admin() {
    const res = await api.get<{ data: AdminDashboardData }>('/dashboard/admin');
    return normalizeAdminDashboard(res.data?.data);
  },
};

export const adminService = {
  async getAuditLogs(params?: { search?: string; action?: string; page?: number; size?: number }) {
    const res = await api.get<{ data: PagedResponse<ActivityLogDTO> }>('/admin/audit-logs', {
      params,
    });
    return normalizePagedResponse<ActivityLogDTO>(res.data?.data);
  },
  async getSettings() {
    const res = await api.get<{ data: AppSettingsDTO }>('/admin/settings');
    return res.data.data;
  },
  async updateSettings(payload: Omit<AppSettingsDTO, 'updatedAt'>) {
    const res = await api.put<{ data: AppSettingsDTO }>('/admin/settings', payload);
    return res.data.data;
  },
};
