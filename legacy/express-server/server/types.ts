import {
  AccountStatus,
  AppSettingsDTO,
  ReportPriority,
  ReportStatus,
  UserRole,
} from '../src/shared/civicDomain';

export interface UserDoc {
  _id: string;
  fullName: string;
  email: string;
  passwordHash: string;
  phone: string;
  role: UserRole;
  accountStatus: AccountStatus;
  createdAt: string;
  updatedAt: string;
}

export interface CategoryDoc {
  _id: string;
  name: string;
  description: string;
  active: boolean;
  createdAt: string;
}

export interface ReportDoc {
  _id: string;
  referenceNumber: string;
  title: string;
  description: string;
  categoryId: string;
  location: string;
  latitude: number | null;
  longitude: number | null;
  imageUrls: string[];
  residentId: string;
  assignedStaffId: string | null;
  priority: ReportPriority;
  status: ReportStatus;
  dueDate: string | null;
  createdAt: string;
  updatedAt: string;
  resolvedAt: string | null;
}

export interface CommentDoc {
  _id: string;
  reportId: string;
  senderId: string;
  message: string;
  senderRole: UserRole;
  isClarificationRequest?: boolean;
  createdAt: string;
}

export interface ActivityLogDoc {
  _id: string;
  reportId: string;
  performedBy: string;
  action: string;
  oldValue: string | null;
  newValue: string | null;
  description: string;
  createdAt: string;
}

export interface NotificationDoc {
  _id: string;
  userId: string;
  reportId: string | null;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
}

export interface DatabaseSchema {
  users: UserDoc[];
  categories: CategoryDoc[];
  reports: ReportDoc[];
  comments: CommentDoc[];
  activity_logs: ActivityLogDoc[];
  notifications: NotificationDoc[];
  settings: AppSettingsDTO;
  reportSequence: number;
}
