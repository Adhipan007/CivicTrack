import test from 'node:test';
import assert from 'node:assert/strict';
import {
  canAssignReport,
  canDeleteReportByResident,
  canEditReportByResident,
  computeDashboardStats,
  computeDueDate,
  filterReportsAssignedToStaff,
  formatCountdownSeconds,
  generateReferenceNumber,
  getPostRegistrationTarget,
  isOverdueReport,
  isValidOtpCode,
  isValidStatusTransition,
  normalizeAdminDashboard,
  normalizePagedResponse,
  normalizeResidentDashboard,
  normalizeStaffDashboard,
  paginateAndSort,
  sanitizeOtpInput,
  validateReportInput,
} from './civicDomain';

test('isOverdueReport accurately computes overdue state from dueDate and unresolved status', () => {
  const now = new Date('2026-12-10T12:00:00.000Z');
  assert.equal(isOverdueReport({ status: 'OPEN', dueDate: '2026-12-09T12:00:00.000Z' }, now), true);
  assert.equal(isOverdueReport({ status: 'IN_PROGRESS', dueDate: '2026-12-11T12:00:00.000Z' }, now), false);
  assert.equal(isOverdueReport({ status: 'RESOLVED', dueDate: '2026-12-01T12:00:00.000Z' }, now), false);
  assert.equal(isOverdueReport({ status: 'CLOSED', dueDate: '2026-12-01T12:00:00.000Z' }, now), false);
  assert.equal(isOverdueReport({ status: 'OPEN', dueDate: null }, now), false);
});

test('resident ownership and eligibility checks enforce permissions', () => {
  assert.equal(canEditReportByResident({ residentId: 'u1', status: 'OPEN' }, 'u1'), true);
  assert.equal(canEditReportByResident({ residentId: 'u1', status: 'AWAITING_INFORMATION' }, 'u1'), true);
  assert.equal(canEditReportByResident({ residentId: 'u1', status: 'RESOLVED' }, 'u1'), false);
  assert.equal(canEditReportByResident({ residentId: 'u1', status: 'OPEN' }, 'u2'), false);
  assert.equal(canDeleteReportByResident({ residentId: 'u1', status: 'OPEN' }, 'u1'), true);
  assert.equal(canDeleteReportByResident({ residentId: 'u1', status: 'IN_PROGRESS' }, 'u1'), false);
});

test('generateReferenceNumber formats padded civic tracking IDs', () => {
  assert.equal(generateReferenceNumber(2026, 1), 'CT-2026-0001');
  assert.equal(generateReferenceNumber(2026, 142), 'CT-2026-0142');
});

test('validateReportInput rejects invalid payloads and accepts valid ones', () => {
  const invalid = validateReportInput({
    title: 'Hi',
    description: 'Short',
    categoryId: '',
    location: '1',
  });
  assert.equal(invalid.valid, false);
  assert.ok(invalid.errors.title);
  assert.ok(invalid.errors.description);
  assert.ok(invalid.errors.categoryId);
  assert.ok(invalid.errors.location);

  const valid = validateReportInput({
    title: 'Broken streetlight on Oak Avenue',
    description: 'The streetlight at the corner of Oak Ave and 4th St has been flickering and completely dark since Tuesday.',
    categoryId: 'cat-2',
    location: '402 Oak Avenue, North District',
  });
  assert.equal(valid.valid, true);
});

test('computeDueDate scales SLA window by priority', () => {
  const settings = { defaultSlaDays: 7, highSlaDays: 3, urgentSlaDays: 1 };
  const urgentDue = computeDueDate('2026-12-01T00:00:00.000Z', 'URGENT', settings);
  const mediumDue = computeDueDate('2026-12-01T00:00:00.000Z', 'MEDIUM', settings);
  assert.equal(urgentDue, '2026-12-02T00:00:00.000Z');
  assert.equal(mediumDue, '2026-12-08T00:00:00.000Z');
});

test('isValidStatusTransition and paginateAndSort behave deterministically', () => {
  assert.equal(isValidStatusTransition('OPEN', 'ASSIGNED'), true);
  assert.equal(isValidStatusTransition('OPEN', 'RESOLVED'), true);
  assert.equal(isValidStatusTransition('CLOSED', 'ASSIGNED'), false);

  const page = paginateAndSort(
    [{ id: '1', name: 'B' }, { id: '2', name: 'A' }, { id: '3', name: 'C' }],
    { page: 0, size: 2, sortBy: 'name', sortDir: 'asc' }
  );
  assert.equal(page.totalElements, 3);
  assert.equal(page.totalPages, 2);
  assert.deepEqual(page.content.map((i) => i.name), ['A', 'B']);

  const malformed = paginateAndSort([{ id: '1' }], { page: Number.NaN, size: Number.NaN });
  assert.equal(malformed.page, 0);
  assert.equal(malformed.size, 10);
  assert.equal(malformed.content.length, 1);
});

test('computeDashboardStats aggregates live counts accurately', () => {
  const now = new Date('2026-12-10T00:00:00.000Z');
  const stats = computeDashboardStats(
    [
      { status: 'OPEN', priority: 'HIGH', categoryId: 'c1', dueDate: '2026-12-08T00:00:00.000Z', assignedStaffId: null },
      { status: 'RESOLVED', priority: 'MEDIUM', categoryId: 'c1', dueDate: '2026-12-05T00:00:00.000Z', assignedStaffId: 's1' },
      { status: 'IN_PROGRESS', priority: 'LOW', categoryId: 'c2', dueDate: '2026-12-15T00:00:00.000Z', assignedStaffId: 's1' },
    ],
    [
      { id: 'c1', name: 'Roads' },
      { id: 'c2', name: 'Lighting' },
    ],
    [
      { role: 'RESIDENT', accountStatus: 'ACTIVE' },
      { role: 'STAFF', accountStatus: 'ACTIVE' },
      { role: 'ADMIN', accountStatus: 'ACTIVE' },
    ],
    now
  );
  assert.equal(stats.totalReports, 3);
  assert.equal(stats.openReports, 1);
  assert.equal(stats.overdueReports, 1);
  assert.equal(stats.resolvedReports, 1);
  assert.equal(stats.totalResidents, 1);
  assert.equal(stats.totalStaff, 1);
  assert.equal(stats.categoryStats[0].total, 2);
});

test('dashboard normalizers safely fill missing arrays and handle empty payloads without crashing', () => {
  const adminEmpty = normalizeAdminDashboard(undefined);
  assert.equal(adminEmpty.totalReports, 0);
  assert.deepEqual(adminEmpty.categoryStats, []);
  assert.deepEqual(adminEmpty.recentActivities, []);
  assert.equal(adminEmpty.statusBreakdown.length, 6);
  assert.equal(adminEmpty.priorityBreakdown.length, 4);

  const adminPartial = normalizeAdminDashboard({
    totalUsers: 5,
    totalReports: 2,
    openReports: 1,
    resolvedReports: 1,
    categoryStats: [{ categoryId: 'c1', categoryName: 'Roads', total: 2 }],
  });
  assert.equal(adminPartial.categoryStats[0].open, 2);
  assert.equal(adminPartial.categoryStats[0].resolved, 0);
  assert.equal(adminPartial.statusBreakdown.find((s) => s.status === 'OPEN')?.count, 1);
  assert.equal(adminPartial.priorityBreakdown.length, 4);

  const staffEmpty = normalizeStaffDashboard(null);
  assert.deepEqual(staffEmpty.priorityQueue, []);
  assert.deepEqual(staffEmpty.recentActivities, []);
  assert.deepEqual(staffEmpty.assignedToMeReports, []);
  assert.equal(staffEmpty.assignedToMeCount, 0);

  const staffAssigned = normalizeStaffDashboard({
    assignedToMeCount: 1,
    assignedToMeReports: [{ id: 'r1', assignedStaffId: 'staff-1' }],
  });
  assert.equal(staffAssigned.assignedToMeCount, 1);
  assert.equal(staffAssigned.assignedToMeReports.length, 1);

  const residentEmpty = normalizeResidentDashboard({});
  assert.deepEqual(residentEmpty.recentReports, []);
  assert.deepEqual(residentEmpty.recentNotifications, []);

  const pagedEmpty = normalizePagedResponse(null);
  assert.deepEqual(pagedEmpty.content, []);
  assert.equal(pagedEmpty.totalPages, 1);
});

test('only ADMIN role can assign reports and post-registration navigates to /login', () => {
  assert.equal(canAssignReport('ADMIN'), true);
  assert.equal(canAssignReport('STAFF'), false);
  assert.equal(canAssignReport('RESIDENT'), false);
  assert.equal(canAssignReport(null), false);
  assert.equal(canAssignReport(undefined), false);
  assert.equal(getPostRegistrationTarget(), '/login');
});

test('filterReportsAssignedToStaff isolates complaints strictly to authenticated staff ID', () => {
  const sampleReports = [
    { id: '1', assignedStaffId: 'staff-a' },
    { id: '2', assignedStaffId: 'staff-b' },
    { id: '3', assignedStaffId: null },
    { id: '4', assignedStaffId: 'staff-a' },
  ] as unknown as Parameters<typeof filterReportsAssignedToStaff>[0];

  assert.deepEqual(
    filterReportsAssignedToStaff(sampleReports, 'staff-a').map((r) => r.id),
    ['1', '4']
  );
  assert.deepEqual(
    filterReportsAssignedToStaff(sampleReports, 'staff-b').map((r) => r.id),
    ['2']
  );
  assert.deepEqual(filterReportsAssignedToStaff(sampleReports, ''), []);
  assert.deepEqual(filterReportsAssignedToStaff(sampleReports, null), []);
});

test('OTP helpers sanitize numeric input, validate 6-digit codes, and format countdowns', () => {
  assert.equal(sanitizeOtpInput('12a-34b 5678'), '123456');
  assert.equal(isValidOtpCode('482910'), true);
  assert.equal(isValidOtpCode('12345'), false);
  assert.equal(isValidOtpCode('12ab56'), false);
  assert.equal(formatCountdownSeconds(300), '05:00');
  assert.equal(formatCountdownSeconds(59), '00:59');
  assert.equal(formatCountdownSeconds(-5), '00:00');
});
