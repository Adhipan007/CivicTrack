import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { AccountStatus, UserRole, paginateAndSort } from '../../src/shared/civicDomain';
import { db } from '../store';
import {
  AuthenticatedRequest,
  authenticate,
  requireRole,
  requireString,
  sanitizeUser,
} from '../security';

export const usersRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

usersRouter.get(
  '/',
  authenticate,
  requireRole('ADMIN', 'STAFF'),
  (req: AuthenticatedRequest, res) => {
    const roleFilter = typeof req.query.role === 'string' ? req.query.role.toUpperCase() : '';
    const statusFilter = typeof req.query.status === 'string' ? req.query.status.toUpperCase() : '';
    const search = typeof req.query.search === 'string' ? req.query.search.trim().toLowerCase() : '';
    const page = Number(req.query.page ?? 0);
    const size = Number(req.query.size ?? 20);

    let list = db.getUsers().map(sanitizeUser);

    // Staff may only list active STAFF members for report assignment
    if (req.authUser!.role === 'STAFF') {
      list = list.filter((u) => u.role === 'STAFF' && u.accountStatus === 'ACTIVE');
    } else {
      if (roleFilter && ['RESIDENT', 'STAFF', 'ADMIN'].includes(roleFilter)) {
        list = list.filter((u) => u.role === roleFilter);
      }
      if (statusFilter && ['ACTIVE', 'INACTIVE'].includes(statusFilter)) {
        list = list.filter((u) => u.accountStatus === statusFilter);
      }
    }

    if (search) {
      list = list.filter(
        (u) =>
          u.fullName.toLowerCase().includes(search) ||
          u.email.toLowerCase().includes(search) ||
          u.phone.toLowerCase().includes(search)
      );
    }

    const paged = paginateAndSort(list, { page, size, sortBy: 'createdAt', sortDir: 'desc' });
    res.json({ success: true, data: paged });
  }
);

usersRouter.post(
  '/staff',
  authenticate,
  requireRole('ADMIN'),
  async (req: AuthenticatedRequest, res) => {
    const fullName = requireString(req.body?.fullName);
    const email = requireString(req.body?.email)?.toLowerCase() ?? null;
    const password = typeof req.body?.password === 'string' ? req.body.password : '';
    const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';
    const requestedRole = typeof req.body?.role === 'string' ? req.body.role.toUpperCase() : 'STAFF';
    const role: UserRole = requestedRole === 'ADMIN' ? 'ADMIN' : 'STAFF';

    if (!fullName || !email || !EMAIL_RE.test(email) || password.length < 8) {
      res.status(400).json({
        success: false,
        message: 'Valid full name, email, and password (min 8 chars) are required.',
      });
      return;
    }

    if (db.findUserByEmail(email)) {
      res.status(409).json({ success: false, message: 'Email is already registered.' });
      return;
    }

    const now = new Date().toISOString();
    const passwordHash = await bcrypt.hash(password, 10);
    const created = db.insertUser({
      _id: db.newId('usr'),
      fullName,
      email,
      passwordHash,
      phone,
      role,
      accountStatus: 'ACTIVE',
      createdAt: now,
      updatedAt: now,
    });

    res.status(201).json({
      success: true,
      message: `${role === 'ADMIN' ? 'Administrator' : 'Staff'} account created.`,
      data: sanitizeUser(created),
    });
  }
);

usersRouter.get('/:id', authenticate, (req: AuthenticatedRequest, res) => {
  const target = db.findUserById(req.params.id);
  if (!target) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }
  if (req.authUser!.role !== 'ADMIN' && req.authUser!._id !== target._id) {
    res.status(403).json({ success: false, message: 'Access denied.' });
    return;
  }
  res.json({ success: true, data: sanitizeUser(target) });
});

usersRouter.put('/:id', authenticate, requireRole('ADMIN'), (req: AuthenticatedRequest, res) => {
  const target = db.findUserById(req.params.id);
  if (!target) {
    res.status(404).json({ success: false, message: 'User not found.' });
    return;
  }

  const fullName = requireString(req.body?.fullName) ?? target.fullName;
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : target.phone;
  const roleInput = typeof req.body?.role === 'string' ? req.body.role.toUpperCase() : target.role;
  const role: UserRole = ['RESIDENT', 'STAFF', 'ADMIN'].includes(roleInput)
    ? (roleInput as UserRole)
    : target.role;

  if (target._id === req.authUser!._id && role !== 'ADMIN') {
    res.status(400).json({ success: false, message: 'Administrators cannot downgrade their own role.' });
    return;
  }

  const updated = db.updateUser(target._id, { fullName, phone, role })!;
  res.json({ success: true, message: 'User updated successfully.', data: sanitizeUser(updated) });
});

usersRouter.put(
  '/:id/status',
  authenticate,
  requireRole('ADMIN'),
  (req: AuthenticatedRequest, res) => {
    const target = db.findUserById(req.params.id);
    if (!target) {
      res.status(404).json({ success: false, message: 'User not found.' });
      return;
    }

    const nextStatusRaw = typeof req.body?.accountStatus === 'string' ? req.body.accountStatus.toUpperCase() : '';
    if (nextStatusRaw !== 'ACTIVE' && nextStatusRaw !== 'INACTIVE') {
      res.status(400).json({ success: false, message: 'Account status must be ACTIVE or INACTIVE.' });
      return;
    }

    if (target._id === req.authUser!._id && nextStatusRaw === 'INACTIVE') {
      res.status(400).json({ success: false, message: 'You cannot deactivate your own active admin account.' });
      return;
    }

    const updated = db.updateUser(target._id, { accountStatus: nextStatusRaw as AccountStatus })!;
    res.json({
      success: true,
      message: `Account ${nextStatusRaw === 'ACTIVE' ? 'activated' : 'deactivated'}.`,
      data: sanitizeUser(updated),
    });
  }
);
