import { Router } from 'express';
import bcrypt from 'bcryptjs';
import { db } from '../store';
import {
  AuthenticatedRequest,
  authenticate,
  clearSessionCookie,
  extractTokenFromRequest,
  requireString,
  sanitizeUser,
  setSessionCookie,
  signAuthToken,
  verifyAuthToken,
} from '../security';

export const authRouter = Router();

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

authRouter.post('/register', async (req, res) => {
  const fullName = requireString(req.body?.fullName);
  const email = requireString(req.body?.email)?.toLowerCase() ?? null;
  const password = typeof req.body?.password === 'string' ? req.body.password : '';
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : '';

  const errors: Record<string, string> = {};
  if (!fullName || fullName.length < 2 || fullName.length > 80) {
    errors.fullName = 'Full name must be between 2 and 80 characters.';
  }
  if (!email || !EMAIL_RE.test(email)) {
    errors.email = 'Please enter a valid email address.';
  }
  if (password.length < 8 || password.length > 100) {
    errors.password = 'Password must be at least 8 characters long.';
  }
  if (phone && phone.length > 30) {
    errors.phone = 'Phone number must be 30 characters or fewer.';
  }

  if (Object.keys(errors).length > 0) {
    res.status(400).json({ success: false, message: 'Validation failed.', errors });
    return;
  }

  if (db.findUserByEmail(email!)) {
    res.status(409).json({
      success: false,
      message: 'An account with this email already exists.',
      errors: { email: 'Email is already registered.' },
    });
    return;
  }

  const now = new Date().toISOString();
  const passwordHash = await bcrypt.hash(password, 10);

  // Public registration strictly creates RESIDENT accounts only.
  const created = db.insertUser({
    _id: db.newId('usr'),
    fullName: fullName!,
    email: email!,
    passwordHash,
    phone,
    role: 'RESIDENT',
    accountStatus: 'ACTIVE',
    createdAt: now,
    updatedAt: now,
  });

  const token = signAuthToken(created);
  setSessionCookie(res, token);
  res.status(201).json({
    success: true,
    message: 'Registration successful.',
    data: {
      token,
      user: sanitizeUser(created),
    },
  });
});

authRouter.post('/login', async (req, res) => {
  const email = requireString(req.body?.email)?.toLowerCase() ?? '';
  const password = typeof req.body?.password === 'string' ? req.body.password : '';

  if (!email || !password) {
    res.status(400).json({ success: false, message: 'Email and password are required.' });
    return;
  }

  const user = db.findUserByEmail(email);
  if (!user) {
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return;
  }

  if (user.accountStatus !== 'ACTIVE') {
    res.status(403).json({
      success: false,
      message: 'This account is deactivated. Please contact your municipal administrator.',
    });
    return;
  }

  const matches = await bcrypt.compare(password, user.passwordHash);
  if (!matches) {
    res.status(401).json({ success: false, message: 'Invalid email or password.' });
    return;
  }

  const token = signAuthToken(user);
  setSessionCookie(res, token);
  res.json({
    success: true,
    message: 'Signed in successfully.',
    data: {
      token,
      user: sanitizeUser(user),
    },
  });
});

authRouter.post('/logout', (_req, res) => {
  clearSessionCookie(res);
  res.json({ success: true, message: 'Signed out successfully.' });
});

authRouter.get('/session', (req, res) => {
  const { token } = extractTokenFromRequest(req);
  if (!token) {
    res.json({ success: true, data: null });
    return;
  }
  try {
    const payload = verifyAuthToken(token);
    const user = db.findUserById(payload.sub);
    if (!user || user.accountStatus !== 'ACTIVE') {
      res.json({ success: true, data: null });
      return;
    }
    const freshToken = signAuthToken(user);
    res.json({
      success: true,
      data: {
        token: freshToken,
        user: sanitizeUser(user),
      },
    });
  } catch {
    res.json({ success: true, data: null });
  }
});

authRouter.get('/me', authenticate, (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const freshToken = signAuthToken(user);
  res.json({
    success: true,
    data: {
      token: freshToken,
      user: sanitizeUser(user),
    },
  });
});

authRouter.put('/profile', authenticate, async (req: AuthenticatedRequest, res) => {
  const user = req.authUser!;
  const fullName = requireString(req.body?.fullName);
  const phone = typeof req.body?.phone === 'string' ? req.body.phone.trim() : user.phone;
  const currentPassword = typeof req.body?.currentPassword === 'string' ? req.body.currentPassword : '';
  const newPassword = typeof req.body?.newPassword === 'string' ? req.body.newPassword : '';

  if (!fullName || fullName.length < 2 || fullName.length > 80) {
    res.status(400).json({ success: false, message: 'Full name must be between 2 and 80 characters.' });
    return;
  }

  const patch: Partial<typeof user> = {
    fullName,
    phone,
  };

  if (newPassword) {
    if (newPassword.length < 8) {
      res.status(400).json({ success: false, message: 'New password must be at least 8 characters.' });
      return;
    }
    const validCurrent = await bcrypt.compare(currentPassword, user.passwordHash);
    if (!validCurrent) {
      res.status(400).json({ success: false, message: 'Current password is incorrect.' });
      return;
    }
    patch.passwordHash = await bcrypt.hash(newPassword, 10);
  }

  const updated = db.updateUser(user._id, patch)!;
  res.json({
    success: true,
    message: 'Profile updated successfully.',
    data: sanitizeUser(updated),
  });
});
