import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import {
  ActivityLogDoc,
  CategoryDoc,
  CommentDoc,
  DatabaseSchema,
  NotificationDoc,
  ReportDoc,
  UserDoc,
} from './types';
import { AppSettingsDTO, generateReferenceNumber } from '../src/shared/civicDomain';

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'civictrack-db.json');

function createSeedData(): DatabaseSchema {
  const hash = (pw: string) => bcrypt.hashSync(pw, 10);
  const now = new Date('2026-12-10T09:00:00.000Z');
  const daysAgo = (d: number) => new Date(now.getTime() - d * 24 * 60 * 60 * 1000).toISOString();
  const daysFromNow = (d: number) => new Date(now.getTime() + d * 24 * 60 * 60 * 1000).toISOString();

  const users: UserDoc[] = [
    {
      _id: 'usr-admin-1',
      fullName: 'Claire Morales',
      email: 'admin@civictrack.gov',
      passwordHash: hash('Admin123!'),
      phone: '(555) 201-4400',
      role: 'ADMIN',
      accountStatus: 'ACTIVE',
      createdAt: daysAgo(45),
      updatedAt: daysAgo(5),
    },
    {
      _id: 'usr-staff-1',
      fullName: 'Sarah Chen',
      email: 'sarah.chen@civictrack.gov',
      passwordHash: hash('Staff123!'),
      phone: '(555) 201-4412',
      role: 'STAFF',
      accountStatus: 'ACTIVE',
      createdAt: daysAgo(40),
      updatedAt: daysAgo(2),
    },
    {
      _id: 'usr-staff-2',
      fullName: 'David Okafor',
      email: 'david.okafor@civictrack.gov',
      passwordHash: hash('Staff123!'),
      phone: '(555) 201-4418',
      role: 'STAFF',
      accountStatus: 'ACTIVE',
      createdAt: daysAgo(35),
      updatedAt: daysAgo(3),
    },
    {
      _id: 'usr-res-1',
      fullName: 'Elena Vance',
      email: 'elena.vance@civictrack.local',
      passwordHash: hash('Resident123!'),
      phone: '(555) 390-8124',
      role: 'RESIDENT',
      accountStatus: 'ACTIVE',
      createdAt: daysAgo(28),
      updatedAt: daysAgo(1),
    },
    {
      _id: 'usr-res-2',
      fullName: 'Marcus Reed',
      email: 'marcus.reed@civictrack.local',
      passwordHash: hash('Resident123!'),
      phone: '(555) 390-8299',
      role: 'RESIDENT',
      accountStatus: 'ACTIVE',
      createdAt: daysAgo(20),
      updatedAt: daysAgo(2),
    },
  ];

  const categories: CategoryDoc[] = [
    {
      _id: 'cat-roads',
      name: 'Road & Pavement Damage',
      description: 'Potholes, cracked asphalt, sunken manholes, and damaged crosswalk markings.',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      _id: 'cat-lighting',
      name: 'Streetlights & Signals',
      description: 'Flickering or dark municipal streetlights, damaged traffic signal heads, and crosswalk beacons.',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      _id: 'cat-water',
      name: 'Water & Drainage',
      description: 'Water main leaks, clogged storm drains, standing water, and broken fire hydrants.',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      _id: 'cat-waste',
      name: 'Waste & Sanitation',
      description: 'Illegal dumping, overflowing public receptacles, and missed municipal debris pickup.',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      _id: 'cat-parks',
      name: 'Parks & Sidewalks',
      description: 'Fallen tree limbs, uplifted sidewalk slabs, and damaged park benches or trails.',
      active: true,
      createdAt: daysAgo(45),
    },
    {
      _id: 'cat-signage',
      name: 'Traffic & Street Signage',
      description: 'Missing stop signs, faded speed limit signs, and obstructed intersection visibility.',
      active: true,
      createdAt: daysAgo(45),
    },
  ];

  const reports: ReportDoc[] = [
    {
      _id: 'rep-101',
      referenceNumber: 'CT-2026-0001',
      title: 'Deep pothole near Main St & 4th Ave crosswalk',
      description: 'A wide asphalt pothole roughly 2 feet across has opened in the westbound lane right before the crosswalk, causing vehicles to swerve toward the bike lane.',
      categoryId: 'cat-roads',
      location: 'Main St & 4th Ave Intersection, Midtown',
      latitude: 45.5231,
      longitude: -122.6765,
      imageUrls: ['/src/assets/images/issue_road_repair_1796896533311.jpg'],
      residentId: 'usr-res-1',
      assignedStaffId: 'usr-staff-1',
      priority: 'HIGH',
      status: 'IN_PROGRESS',
      dueDate: daysFromNow(2),
      createdAt: daysAgo(5),
      updatedAt: daysAgo(1),
      resolvedAt: null,
    },
    {
      _id: 'rep-102',
      referenceNumber: 'CT-2026-0002',
      title: 'Two park trail streetlights out along Cedar Creek Path',
      description: 'Light poles #14 and #15 along the paved pedestrian trail behind Cedar Creek Park remain dark after dusk, creating a long unlit stretch.',
      categoryId: 'cat-lighting',
      location: 'Cedar Creek Trail, North Entrance near Elm St',
      latitude: 45.5284,
      longitude: -122.6812,
      imageUrls: ['/src/assets/images/issue_streetlight_park_1796896532925.jpg'],
      residentId: 'usr-res-1',
      assignedStaffId: 'usr-staff-2',
      priority: 'MEDIUM',
      status: 'RESOLVED',
      dueDate: daysAgo(1),
      createdAt: daysAgo(9),
      updatedAt: daysAgo(2),
      resolvedAt: daysAgo(2),
    },
    {
      _id: 'rep-103',
      referenceNumber: 'CT-2026-0003',
      title: 'Steady water seepage from curb valve box',
      description: 'Clean water has been seeping out of the municipal utility valve cover onto the sidewalk for 36 hours, pooling along the gutter.',
      categoryId: 'cat-water',
      location: '1142 Birchwood Terrace',
      latitude: 45.5198,
      longitude: -122.6691,
      imageUrls: [],
      residentId: 'usr-res-1',
      assignedStaffId: 'usr-staff-1',
      priority: 'URGENT',
      status: 'AWAITING_INFORMATION',
      dueDate: daysAgo(2),
      createdAt: daysAgo(4),
      updatedAt: daysAgo(1),
      resolvedAt: null,
    },
    {
      _id: 'rep-104',
      referenceNumber: 'CT-2026-0004',
      title: 'Overflowing public recycling bins outside Market Plaza',
      description: 'All three municipal bins on the east plaza corner are overflowing with cardboard and household waste after the weekend market.',
      categoryId: 'cat-waste',
      location: '210 Market Plaza, East Corner',
      latitude: 45.5212,
      longitude: -122.6733,
      imageUrls: [],
      residentId: 'usr-res-2',
      assignedStaffId: null,
      priority: 'MEDIUM',
      status: 'OPEN',
      dueDate: daysFromNow(4),
      createdAt: daysAgo(1),
      updatedAt: daysAgo(1),
      resolvedAt: null,
    },
    {
      _id: 'rep-105',
      referenceNumber: 'CT-2026-0005',
      title: 'Leaning stop sign after delivery truck impact',
      description: 'The stop sign facing southbound traffic on Pine St is tilted at a 35-degree angle and partially obscured by a low maple branch.',
      categoryId: 'cat-signage',
      location: 'Pine St & 9th Ave, Southbound Corner',
      latitude: 45.5256,
      longitude: -122.6648,
      imageUrls: [],
      residentId: 'usr-res-2',
      assignedStaffId: 'usr-staff-2',
      priority: 'HIGH',
      status: 'ASSIGNED',
      dueDate: daysAgo(1),
      createdAt: daysAgo(6),
      updatedAt: daysAgo(3),
      resolvedAt: null,
    },
  ];

  const comments: CommentDoc[] = [
    {
      _id: 'cmt-1',
      reportId: 'rep-101',
      senderId: 'usr-staff-1',
      senderRole: 'STAFF',
      message: 'Public works crew inspected the intersection and placed temporary cones. Cold-patch crew is scheduled for permanent asphalt infill.',
      isClarificationRequest: false,
      createdAt: daysAgo(2),
    },
    {
      _id: 'cmt-2',
      reportId: 'rep-103',
      senderId: 'usr-staff-1',
      senderRole: 'STAFF',
      message: 'Could you confirm whether the water seepage increases during early morning hours or remains constant throughout the day? Also please share if the meter lid is stamped "CITY" or "IRR".',
      isClarificationRequest: true,
      createdAt: daysAgo(1),
    },
    {
      _id: 'cmt-3',
      reportId: 'rep-102',
      senderId: 'usr-staff-2',
      senderRole: 'STAFF',
      message: 'Replaced failed photocell relay and swapped both LED driver modules on poles #14 and #15. Verified illumination after dusk.',
      isClarificationRequest: false,
      createdAt: daysAgo(2),
    },
  ];

  const activity_logs: ActivityLogDoc[] = [
    {
      _id: 'act-1',
      reportId: 'rep-101',
      performedBy: 'usr-res-1',
      action: 'REPORT_CREATED',
      oldValue: null,
      newValue: 'OPEN',
      description: 'Submitted issue CT-2026-0001 for Road & Pavement Damage.',
      createdAt: daysAgo(5),
    },
    {
      _id: 'act-2',
      reportId: 'rep-101',
      performedBy: 'usr-staff-1',
      action: 'ASSIGNED_STAFF',
      oldValue: 'Unassigned',
      newValue: 'Sarah Chen',
      description: 'Assigned report to Sarah Chen (Public Works).',
      createdAt: daysAgo(4),
    },
    {
      _id: 'act-3',
      reportId: 'rep-101',
      performedBy: 'usr-staff-1',
      action: 'STATUS_CHANGED',
      oldValue: 'ASSIGNED',
      newValue: 'IN_PROGRESS',
      description: 'Moved report to In Progress after site inspection.',
      createdAt: daysAgo(2),
    },
    {
      _id: 'act-4',
      reportId: 'rep-103',
      performedBy: 'usr-staff-1',
      action: 'CLARIFICATION_REQUESTED',
      oldValue: 'IN_PROGRESS',
      newValue: 'AWAITING_INFORMATION',
      description: 'Requested additional details about valve box markings from resident.',
      createdAt: daysAgo(1),
    },
    {
      _id: 'act-5',
      reportId: 'rep-102',
      performedBy: 'usr-staff-2',
      action: 'REPORT_RESOLVED',
      oldValue: 'IN_PROGRESS',
      newValue: 'RESOLVED',
      description: 'Completed LED driver and relay replacement; marked resolved.',
      createdAt: daysAgo(2),
    },
  ];

  const notifications: NotificationDoc[] = [
    {
      _id: 'not-1',
      userId: 'usr-res-1',
      reportId: 'rep-103',
      title: 'Information requested on CT-2026-0003',
      message: 'Sarah Chen requested clarification on your water seepage report at 1142 Birchwood Terrace.',
      isRead: false,
      createdAt: daysAgo(1),
    },
    {
      _id: 'not-2',
      userId: 'usr-res-1',
      reportId: 'rep-101',
      title: 'CT-2026-0001 is now In Progress',
      message: 'Public works crew inspected Main St & 4th Ave and scheduled permanent repair.',
      isRead: false,
      createdAt: daysAgo(2),
    },
    {
      _id: 'not-3',
      userId: 'usr-res-1',
      reportId: 'rep-102',
      title: 'Issue CT-2026-0002 Resolved',
      message: 'Streetlights along Cedar Creek Trail have been repaired and verified.',
      isRead: true,
      createdAt: daysAgo(2),
    },
  ];

  const settings: AppSettingsDTO = {
    municipalityName: 'City of Oakridge Public Works',
    defaultSlaDays: 7,
    highSlaDays: 3,
    urgentSlaDays: 1,
    allowPublicTracking: true,
    maxImagesPerReport: 4,
    updatedAt: daysAgo(10),
  };

  return {
    users,
    categories,
    reports,
    comments,
    activity_logs,
    notifications,
    settings,
    reportSequence: 5,
  };
}

class PersistentStore {
  private data: DatabaseSchema;

  constructor() {
    this.data = this.loadOrInitialize();
  }

  private loadOrInitialize(): DatabaseSchema {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    if (fs.existsSync(DB_FILE)) {
      try {
        const raw = fs.readFileSync(DB_FILE, 'utf-8');
        const parsed = JSON.parse(raw) as DatabaseSchema;
        if (parsed && Array.isArray(parsed.users) && Array.isArray(parsed.reports)) {
          return parsed;
        }
      } catch {
        // Re-seed if corrupted
      }
    }
    const seeded = createSeedData();
    this.writeAtomic(seeded);
    return seeded;
  }

  private writeAtomic(data: DatabaseSchema): void {
    fs.mkdirSync(DATA_DIR, { recursive: true });
    const tmpFile = `${DB_FILE}.${process.pid}.tmp`;
    fs.writeFileSync(tmpFile, JSON.stringify(data, null, 2), 'utf-8');
    fs.renameSync(tmpFile, DB_FILE);
  }

  private persist(): void {
    this.writeAtomic(this.data);
  }

  newId(prefix: string): string {
    return `${prefix}-${crypto.randomUUID().slice(0, 8)}`;
  }

  // Users
  getUsers(): UserDoc[] {
    return this.data.users;
  }

  findUserById(id: string): UserDoc | undefined {
    return this.data.users.find((u) => u._id === id);
  }

  findUserByEmail(email: string): UserDoc | undefined {
    const normalized = email.trim().toLowerCase();
    return this.data.users.find((u) => u.email.toLowerCase() === normalized);
  }

  insertUser(user: UserDoc): UserDoc {
    this.data.users.push(user);
    this.persist();
    return user;
  }

  updateUser(id: string, patch: Partial<UserDoc>): UserDoc | undefined {
    const user = this.findUserById(id);
    if (!user) return undefined;
    Object.assign(user, patch, { updatedAt: new Date().toISOString() });
    this.persist();
    return user;
  }

  // Categories
  getCategories(): CategoryDoc[] {
    return this.data.categories;
  }

  findCategoryById(id: string): CategoryDoc | undefined {
    return this.data.categories.find((c) => c._id === id);
  }

  insertCategory(cat: CategoryDoc): CategoryDoc {
    this.data.categories.push(cat);
    this.persist();
    return cat;
  }

  updateCategory(id: string, patch: Partial<CategoryDoc>): CategoryDoc | undefined {
    const cat = this.findCategoryById(id);
    if (!cat) return undefined;
    Object.assign(cat, patch);
    this.persist();
    return cat;
  }

  deleteCategory(id: string): boolean {
    const idx = this.data.categories.findIndex((c) => c._id === id);
    if (idx === -1) return false;
    this.data.categories.splice(idx, 1);
    this.persist();
    return true;
  }

  // Reports
  getReports(): ReportDoc[] {
    return this.data.reports;
  }

  findReportById(id: string): ReportDoc | undefined {
    return this.data.reports.find((r) => r._id === id);
  }

  findReportByReference(ref: string): ReportDoc | undefined {
    const normalized = ref.trim().toUpperCase();
    return this.data.reports.find((r) => r.referenceNumber.toUpperCase() === normalized);
  }

  nextReferenceNumber(): string {
    this.data.reportSequence += 1;
    const year = new Date().getFullYear();
    let candidate = generateReferenceNumber(year, this.data.reportSequence);
    while (this.findReportByReference(candidate)) {
      this.data.reportSequence += 1;
      candidate = generateReferenceNumber(year, this.data.reportSequence);
    }
    return candidate;
  }

  insertReport(report: ReportDoc): ReportDoc {
    this.data.reports.unshift(report);
    this.persist();
    return report;
  }

  updateReport(id: string, patch: Partial<ReportDoc>): ReportDoc | undefined {
    const rep = this.findReportById(id);
    if (!rep) return undefined;
    Object.assign(rep, patch, { updatedAt: new Date().toISOString() });
    this.persist();
    return rep;
  }

  deleteReport(id: string): boolean {
    const idx = this.data.reports.findIndex((r) => r._id === id);
    if (idx === -1) return false;
    this.data.reports.splice(idx, 1);
    this.data.comments = this.data.comments.filter((c) => c.reportId !== id);
    this.data.activity_logs = this.data.activity_logs.filter((a) => a.reportId !== id);
    this.persist();
    return true;
  }

  // Comments
  getCommentsByReport(reportId: string): CommentDoc[] {
    return this.data.comments
      .filter((c) => c.reportId === reportId)
      .sort((a, b) => a.createdAt.localeCompare(b.createdAt));
  }

  insertComment(comment: CommentDoc): CommentDoc {
    this.data.comments.push(comment);
    this.persist();
    return comment;
  }

  // Activity Logs
  getAllActivityLogs(): ActivityLogDoc[] {
    return [...this.data.activity_logs].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  getActivityByReport(reportId: string): ActivityLogDoc[] {
    return this.data.activity_logs
      .filter((a) => a.reportId === reportId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  insertActivityLog(log: ActivityLogDoc): ActivityLogDoc {
    this.data.activity_logs.unshift(log);
    this.persist();
    return log;
  }

  // Notifications
  getNotificationsByUser(userId: string): NotificationDoc[] {
    return this.data.notifications
      .filter((n) => n.userId === userId)
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }

  findNotificationById(id: string): NotificationDoc | undefined {
    return this.data.notifications.find((n) => n._id === id);
  }

  insertNotification(notification: NotificationDoc): NotificationDoc {
    this.data.notifications.unshift(notification);
    this.persist();
    return notification;
  }

  markNotificationRead(id: string): NotificationDoc | undefined {
    const notif = this.findNotificationById(id);
    if (!notif) return undefined;
    notif.isRead = true;
    this.persist();
    return notif;
  }

  markAllNotificationsRead(userId: string): void {
    for (const notif of this.data.notifications) {
      if (notif.userId === userId) {
        notif.isRead = true;
      }
    }
    this.persist();
  }

  // Settings
  getSettings(): AppSettingsDTO {
    return this.data.settings;
  }

  updateSettings(patch: Partial<AppSettingsDTO>): AppSettingsDTO {
    Object.assign(this.data.settings, patch, { updatedAt: new Date().toISOString() });
    this.persist();
    return this.data.settings;
  }
}

export const db = new PersistentStore();
