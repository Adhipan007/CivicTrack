export type UserRole = 'RESIDENT' | 'STAFF' | 'ADMIN';
export type AccountStatus = 'ACTIVE' | 'INACTIVE';

export type ReportStatus =
  | 'OPEN'
  | 'ASSIGNED'
  | 'IN_PROGRESS'
  | 'AWAITING_INFORMATION'
  | 'RESOLVED'
  | 'CLOSED';

export type ReportPriority = 'LOW' | 'MEDIUM' | 'HIGH' | 'URGENT';

export interface UserDTO {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDTO {
  id: string;
  name: string;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface ReportDTO {
  id: string;
  referenceNumber: string;
  title: string;
  description: string;
  categoryId: string;
  categoryName?: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  imageUrls: string[];
  residentId: string;
  residentName?: string;
  residentEmail?: string;
  assignedStaffId: string | null;
  assignedStaffName?: string | null;
  priority: ReportPriority;
  status: ReportStatus;
  dueDate: string | null;
  overdue: boolean;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface CommentDTO {
  id: string;
  reportId: string;
  senderId: string;
  senderName: string;
  senderRole: UserRole;
  message: string;
  isClarificationRequest?: boolean;
  createdAt: string;
}

export interface ActivityLogDTO {
  id: string;
  reportId: string;
  reportReference?: string;
  performedBy: string;
  performedByName?: string;
  performedByRole?: UserRole;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  description: string;
  createdAt: string;
}

export interface NotificationDTO {
  id: string;
  userId: string;
  reportId: string | null;
  reportReference?: string | null;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface AppSettingsDTO {
  municipalityName: string;
  defaultSlaDays: number;
  urgentSlaDays: number;
  highSlaDays: number;
  allowPublicTracking: boolean;
  maxImagesPerReport: number;
  updatedAt: string;
}

export interface PagedResponse<T> {
  content: T[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export const REPORT_STATUSES: ReportStatus[] = [
  'OPEN',
  'ASSIGNED',
  'IN_PROGRESS',
  'AWAITING_INFORMATION',
  'RESOLVED',
  'CLOSED',
];

export const REPORT_PRIORITIES: ReportPriority[] = ['LOW', 'MEDIUM', 'HIGH', 'URGENT'];

export const STATUS_LABELS: Record<ReportStatus, string> = {
  OPEN: 'Open',
  ASSIGNED: 'Assigned',
  IN_PROGRESS: 'In Progress',
  AWAITING_INFORMATION: 'Awaiting Info',
  RESOLVED: 'Resolved',
  CLOSED: 'Closed',
};

export const PRIORITY_LABELS: Record<ReportPriority, string> = {
  LOW: 'Low',
  MEDIUM: 'Medium',
  HIGH: 'High',
  URGENT: 'Urgent',
};

export function isOverdueReport(
  report: { status: ReportStatus; dueDate: string | null },
  now: Date = new Date()
): boolean {
  if (!report.dueDate) return false;
  if (report.status === 'RESOLVED' || report.status === 'CLOSED') return false;
  const dueMs = new Date(report.dueDate).getTime();
  if (Number.isNaN(dueMs)) return false;
  return dueMs < now.getTime();
}

export function canEditReportByResident(
  report: { residentId: string; status: ReportStatus },
  userId: string
): boolean {
  if (report.residentId !== userId) return false;
  return report.status === 'OPEN' || report.status === 'AWAITING_INFORMATION';
}

export function canDeleteReportByResident(
  report: { residentId: string; status: ReportStatus },
  userId: string
): boolean {
  if (report.residentId !== userId) return false;
  return report.status === 'OPEN';
}

const VALID_TRANSITIONS: Record<ReportStatus, ReportStatus[]> = {
  OPEN: ['OPEN', 'ASSIGNED', 'IN_PROGRESS', 'AWAITING_INFORMATION', 'RESOLVED', 'CLOSED'],
  ASSIGNED: ['ASSIGNED', 'IN_PROGRESS', 'AWAITING_INFORMATION', 'RESOLVED', 'CLOSED', 'OPEN'],
  IN_PROGRESS: ['IN_PROGRESS', 'AWAITING_INFORMATION', 'RESOLVED', 'CLOSED', 'ASSIGNED'],
  AWAITING_INFORMATION: ['AWAITING_INFORMATION', 'IN_PROGRESS', 'ASSIGNED', 'RESOLVED', 'CLOSED'],
  RESOLVED: ['RESOLVED', 'CLOSED', 'IN_PROGRESS'],
  CLOSED: ['CLOSED', 'OPEN'],
};

export function isValidStatusTransition(current: ReportStatus, next: ReportStatus): boolean {
  return VALID_TRANSITIONS[current]?.includes(next) ?? false;
}

export function canAssignReport(role?: UserRole | null): boolean {
  return role === 'ADMIN';
}

export function filterReportsAssignedToStaff(
  reports: ReportDTO[],
  staffUserId: string | null | undefined
): ReportDTO[] {
  if (!staffUserId) return [];
  const normalizedId = staffUserId.trim();
  if (!normalizedId) return [];
  return reports.filter((r) => r.assignedStaffId === normalizedId);
}

export const REGISTRATION_SUCCESS_MESSAGE =
  'Account created successfully! Please sign in with your email and password.';

export const PASSWORD_RESET_SUCCESS_MESSAGE =
  'Password reset successful! Sign in with your new password and verify with your email code.';

export function getPostRegistrationTarget(): string {
  return '/login';
}

export function sanitizeOtpInput(raw: string): string {
  return raw.replace(/\D/g, '').slice(0, 6);
}

export function isValidOtpCode(otp: string): boolean {
  return /^\d{6}$/.test(otp.trim());
}

export function formatCountdownSeconds(totalSeconds: number): string {
  const safe = Number.isFinite(totalSeconds) ? Math.max(0, Math.floor(totalSeconds)) : 0;
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function generateReferenceNumber(year: number, sequence: number): string {
  const safeSeq = Math.max(1, Math.floor(sequence));
  return `CT-${year}-${String(safeSeq).padStart(4, '0')}`;
}

export function computeDueDate(
  createdAtIso: string,
  priority: ReportPriority,
  settings: Pick<AppSettingsDTO, 'defaultSlaDays' | 'highSlaDays' | 'urgentSlaDays'>
): string {
  const created = new Date(createdAtIso);
  let days = settings.defaultSlaDays;
  if (priority === 'URGENT') days = settings.urgentSlaDays;
  else if (priority === 'HIGH') days = settings.highSlaDays;
  else if (priority === 'LOW') days = Math.max(settings.defaultSlaDays, 10);
  const due = new Date(created.getTime() + days * 24 * 60 * 60 * 1000);
  return due.toISOString();
}

export interface ReportValidationErrors {
  title?: string;
  description?: string;
  categoryId?: string;
  location?: string;
  latitude?: string;
  longitude?: string;
}

export function validateReportInput(input: {
  title?: unknown;
  description?: unknown;
  categoryId?: unknown;
  location?: unknown;
  latitude?: unknown;
  longitude?: unknown;
}): { valid: boolean; errors: ReportValidationErrors } {
  const errors: ReportValidationErrors = {};
  const title = typeof input.title === 'string' ? input.title.trim() : '';
  const description = typeof input.description === 'string' ? input.description.trim() : '';
  const categoryId = typeof input.categoryId === 'string' ? input.categoryId.trim() : '';
  const location = typeof input.location === 'string' ? input.location.trim() : '';

  if (title.length < 5 || title.length > 140) {
    errors.title = 'Title must be between 5 and 140 characters.';
  }
  if (description.length < 15 || description.length > 2000) {
    errors.description = 'Description must be between 15 and 2000 characters.';
  }
  if (!categoryId) {
    errors.categoryId = 'Please select an issue category.';
  }
  if (location.length < 4 || location.length > 240) {
    errors.location = 'Please enter a valid street address or landmark (4-240 chars).';
  }

  if (input.latitude !== undefined && input.latitude !== null && input.latitude !== '') {
    const lat = Number(input.latitude);
    if (Number.isNaN(lat) || lat < -90 || lat > 90) {
      errors.latitude = 'Latitude must be between -90 and 90.';
    }
  }
  if (input.longitude !== undefined && input.longitude !== null && input.longitude !== '') {
    const lng = Number(input.longitude);
    if (Number.isNaN(lng) || lng < -180 || lng > 180) {
      errors.longitude = 'Longitude must be between -180 and 180.';
    }
  }

  return { valid: Object.keys(errors).length === 0, errors };
}

export function paginateAndSort<T>(
  items: T[],
  options: {
    page?: number;
    size?: number;
    sortBy?: keyof T;
    sortDir?: 'asc' | 'desc';
  } = {}
): PagedResponse<T> {
  const rawPage = Number(options.page);
  const rawSize = Number(options.size);
  const page = Number.isFinite(rawPage) ? Math.max(0, Math.floor(rawPage)) : 0;
  const size = Number.isFinite(rawSize) ? Math.min(100, Math.max(1, Math.floor(rawSize))) : 10;
  const sorted = [...items];

  if (options.sortBy) {
    const key = options.sortBy;
    const dir = options.sortDir === 'asc' ? 1 : -1;
    sorted.sort((a, b) => {
      const av = a[key];
      const bv = b[key];
      if (av === bv) return 0;
      if (av === null || av === undefined) return 1;
      if (bv === null || bv === undefined) return -1;
      return String(av).localeCompare(String(bv)) * dir;
    });
  }

  const totalElements = sorted.length;
  const totalPages = Math.max(1, Math.ceil(totalElements / size));
  const start = page * size;
  const content = sorted.slice(start, start + size);

  return {
    content,
    page,
    size,
    totalElements,
    totalPages,
  };
}

export function computeDashboardStats(
  reports: Array<{
    status: ReportStatus;
    priority: ReportPriority;
    categoryId: string;
    dueDate: string | null;
    assignedStaffId: string | null;
  }>,
  categories: Array<{ id: string; name: string }>,
  users: Array<{ role: UserRole; accountStatus: AccountStatus }>,
  now: Date = new Date()
) {
  const openReports = reports.filter((r) => r.status === 'OPEN').length;
  const assignedReports = reports.filter((r) => r.status === 'ASSIGNED').length;
  const inProgressReports = reports.filter((r) => r.status === 'IN_PROGRESS').length;
  const awaitingInfoReports = reports.filter((r) => r.status === 'AWAITING_INFORMATION').length;
  const resolvedReports = reports.filter(
    (r) => r.status === 'RESOLVED' || r.status === 'CLOSED'
  ).length;
  const overdueReports = reports.filter((r) => isOverdueReport(r, now)).length;

  const categoryStats = categories.map((cat) => {
    const catReports = reports.filter((r) => r.categoryId === cat.id);
    return {
      categoryId: cat.id,
      categoryName: cat.name,
      total: catReports.length,
      open: catReports.filter((r) => r.status !== 'RESOLVED' && r.status !== 'CLOSED').length,
      resolved: catReports.filter((r) => r.status === 'RESOLVED' || r.status === 'CLOSED').length,
    };
  });

  const statusBreakdown = REPORT_STATUSES.map((status) => ({
    status,
    label: STATUS_LABELS[status],
    count: reports.filter((r) => r.status === status).length,
  }));

  const priorityBreakdown = REPORT_PRIORITIES.map((priority) => ({
    priority,
    label: PRIORITY_LABELS[priority],
    count: reports.filter((r) => r.priority === priority).length,
  }));

  return {
    totalReports: reports.length,
    openReports,
    assignedReports,
    inProgressReports,
    awaitingInfoReports,
    resolvedReports,
    overdueReports,
    totalUsers: users.length,
    totalResidents: users.filter((u) => u.role === 'RESIDENT').length,
    totalStaff: users.filter((u) => u.role === 'STAFF').length,
    activeUsers: users.filter((u) => u.accountStatus === 'ACTIVE').length,
    categoryStats,
    statusBreakdown,
    priorityBreakdown,
  };
}

export interface ResidentDashboardPayload {
  totalReports: number;
  openReports: number;
  inProgressReports: number;
  resolvedReports: number;
  awaitingInfoReports: number;
  recentReports: ReportDTO[];
  recentNotifications: NotificationDTO[];
}

export interface StaffDashboardPayload {
  totalReports: number;
  openReports: number;
  assignedReports: number;
  inProgressReports: number;
  resolvedReports: number;
  overdueReports: number;
  assignedToMeCount: number;
  assignedToMeReports: ReportDTO[];
  recentActivities: ActivityLogDTO[];
  priorityQueue: ReportDTO[];
}

export interface AdminCategoryStat {
  categoryId: string;
  categoryName: string;
  total: number;
  open: number;
  resolved: number;
}

export interface AdminDashboardPayload {
  totalReports: number;
  openReports: number;
  assignedReports: number;
  inProgressReports: number;
  awaitingInfoReports: number;
  resolvedReports: number;
  overdueReports: number;
  totalUsers: number;
  totalResidents: number;
  totalStaff: number;
  activeUsers: number;
  categoryStats: AdminCategoryStat[];
  statusBreakdown: Array<{ status: ReportStatus; label: string; count: number }>;
  priorityBreakdown: Array<{ priority: ReportPriority; label: string; count: number }>;
  recentActivities: ActivityLogDTO[];
}

function toSafeCount(value: unknown): number {
  const num = Number(value);
  return Number.isFinite(num) && num >= 0 ? Math.floor(num) : 0;
}

export function normalizePagedResponse<T>(raw: unknown): PagedResponse<T> {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const content = Array.isArray(obj.content) ? (obj.content as T[]) : [];
  const size = Math.max(1, toSafeCount(obj.size) || 10);
  const totalElements = toSafeCount(obj.totalElements || content.length);
  const totalPages = Math.max(1, toSafeCount(obj.totalPages) || Math.ceil(totalElements / size));
  return {
    content,
    page: toSafeCount(obj.page),
    size,
    totalElements,
    totalPages,
  };
}

export function normalizeResidentDashboard(raw: unknown): ResidentDashboardPayload {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  return {
    totalReports: toSafeCount(obj.totalReports),
    openReports: toSafeCount(obj.openReports),
    inProgressReports: toSafeCount(obj.inProgressReports),
    resolvedReports: toSafeCount(obj.resolvedReports),
    awaitingInfoReports: toSafeCount(obj.awaitingInfoReports),
    recentReports: Array.isArray(obj.recentReports) ? (obj.recentReports as ReportDTO[]) : [],
    recentNotifications: Array.isArray(obj.recentNotifications)
      ? (obj.recentNotifications as NotificationDTO[])
      : [],
  };
}

export function normalizeStaffDashboard(raw: unknown): StaffDashboardPayload {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;
  const assignedToMeReports = Array.isArray(obj.assignedToMeReports)
    ? (obj.assignedToMeReports as ReportDTO[])
    : [];
  const rawAssignedCount = obj.assignedToMeCount;
  const assignedToMeCount =
    rawAssignedCount !== undefined && rawAssignedCount !== null
      ? toSafeCount(rawAssignedCount)
      : assignedToMeReports.length;
  return {
    totalReports: toSafeCount(obj.totalReports),
    openReports: toSafeCount(obj.openReports),
    assignedReports: toSafeCount(obj.assignedReports),
    inProgressReports: toSafeCount(obj.inProgressReports),
    resolvedReports: toSafeCount(obj.resolvedReports),
    overdueReports: toSafeCount(obj.overdueReports),
    assignedToMeCount,
    assignedToMeReports,
    recentActivities: Array.isArray(obj.recentActivities)
      ? (obj.recentActivities as ActivityLogDTO[])
      : [],
    priorityQueue: Array.isArray(obj.priorityQueue) ? (obj.priorityQueue as ReportDTO[]) : [],
  };
}

export function normalizeAdminDashboard(raw: unknown): AdminDashboardPayload {
  const obj = (raw && typeof raw === 'object' ? raw : {}) as Record<string, unknown>;

  const rawCategories = Array.isArray(obj.categoryStats) ? obj.categoryStats : [];
  const categoryStats: AdminCategoryStat[] = rawCategories.map((item, idx) => {
    const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
    const total = toSafeCount(rec.total);
    const resolved = toSafeCount(rec.resolved);
    const open = rec.open !== undefined ? toSafeCount(rec.open) : Math.max(0, total - resolved);
    return {
      categoryId: typeof rec.categoryId === 'string' && rec.categoryId ? rec.categoryId : `cat-${idx}`,
      categoryName: typeof rec.categoryName === 'string' && rec.categoryName ? rec.categoryName : 'Uncategorized',
      total,
      open,
      resolved,
    };
  });

  const rawStatuses = Array.isArray(obj.statusBreakdown) ? obj.statusBreakdown : null;
  const statusBreakdown = rawStatuses
    ? rawStatuses.map((item) => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const st = (typeof rec.status === 'string' ? rec.status : 'OPEN') as ReportStatus;
        return {
          status: st,
          label: typeof rec.label === 'string' ? rec.label : STATUS_LABELS[st] ?? st,
          count: toSafeCount(rec.count),
        };
      })
    : REPORT_STATUSES.map((status) => ({
        status,
        label: STATUS_LABELS[status],
        count:
          status === 'OPEN'
            ? toSafeCount(obj.openReports)
            : status === 'ASSIGNED'
            ? toSafeCount(obj.assignedReports)
            : status === 'IN_PROGRESS'
            ? toSafeCount(obj.inProgressReports)
            : status === 'AWAITING_INFORMATION'
            ? toSafeCount(obj.awaitingInfoReports)
            : status === 'RESOLVED'
            ? toSafeCount(obj.resolvedReports)
            : 0,
      }));

  const rawPriorities = Array.isArray(obj.priorityBreakdown) ? obj.priorityBreakdown : null;
  const priorityBreakdown = rawPriorities
    ? rawPriorities.map((item) => {
        const rec = (item && typeof item === 'object' ? item : {}) as Record<string, unknown>;
        const pr = (typeof rec.priority === 'string' ? rec.priority : 'MEDIUM') as ReportPriority;
        return {
          priority: pr,
          label: typeof rec.label === 'string' ? rec.label : PRIORITY_LABELS[pr] ?? pr,
          count: toSafeCount(rec.count),
        };
      })
    : REPORT_PRIORITIES.map((priority) => ({
        priority,
        label: PRIORITY_LABELS[priority],
        count: 0,
      }));

  return {
    totalReports: toSafeCount(obj.totalReports),
    openReports: toSafeCount(obj.openReports),
    assignedReports: toSafeCount(obj.assignedReports),
    inProgressReports: toSafeCount(obj.inProgressReports),
    awaitingInfoReports: toSafeCount(obj.awaitingInfoReports),
    resolvedReports: toSafeCount(obj.resolvedReports),
    overdueReports: toSafeCount(obj.overdueReports),
    totalUsers: toSafeCount(obj.totalUsers),
    totalResidents: toSafeCount(obj.totalResidents),
    totalStaff: toSafeCount(obj.totalStaff),
    activeUsers: toSafeCount(obj.activeUsers),
    categoryStats,
    statusBreakdown,
    priorityBreakdown,
    recentActivities: Array.isArray(obj.recentActivities)
      ? (obj.recentActivities as ActivityLogDTO[])
      : [],
  };
}
