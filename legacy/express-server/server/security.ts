import crypto from 'node:crypto';
import jwt from 'jsonwebtoken';
import type { NextFunction, Request, Response } from 'express';
import { UserDTO, UserRole } from '../src/shared/civicDomain';
import { UserDoc } from './types';
import { db } from './store';

const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32).toString('hex');

function getJwtSecret(): string {
  const configured = process.env.JWT_SECRET?.trim();
  return configured && configured.length >= 16 ? configured : EPHEMERAL_FALLBACK_SECRET;
}

export interface AuthTokenPayload {
  sub: string;
  email: string;
  role: UserRole;
}

export interface AuthenticatedRequest extends Request {
  authUser?: UserDoc;
}

export function signAuthToken(user: UserDoc): string {
  const payload: AuthTokenPayload = {
    sub: user._id,
    email: user.email,
    role: user.role,
  };
  return jwt.sign(payload, getJwtSecret(), { expiresIn: '24h' });
}

export function verifyAuthToken(token: string): AuthTokenPayload {
  return jwt.verify(token, getJwtSecret()) as AuthTokenPayload;
}

export function sanitizeUser(user: UserDoc): UserDTO {
  return {
    id: user._id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone,
    role: user.role,
    accountStatus: user.accountStatus,
    createdAt: user.createdAt,
    updatedAt: user.updatedAt,
  };
}

export function parseCookies(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) return {};
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const idx = part.indexOf('=');
    if (idx > 0) {
      const key = part.slice(0, idx).trim();
      const val = part.slice(idx + 1).trim();
      try {
        result[key] = decodeURIComponent(val);
      } catch {
        result[key] = val;
      }
    }
  }
  return result;
}

export function setSessionCookie(res: Response, token: string): void {
  const encoded = encodeURIComponent(token);
  const maxAge = 24 * 60 * 60;
  res.setHeader(
    'Set-Cookie',
    `civictrack_token=${encoded}; Path=/; Max-Age=${maxAge}; HttpOnly; Secure; SameSite=None; Partitioned`
  );
}

export function clearSessionCookie(res: Response): void {
  res.setHeader(
    'Set-Cookie',
    'civictrack_token=; Path=/; Max-Age=0; HttpOnly; Secure; SameSite=None; Partitioned'
  );
}

export function extractTokenFromRequest(req: Request): { token: string | null; viaCookie: boolean } {
  const authHeader = req.headers.authorization;
  if (typeof authHeader === 'string' && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    if (token) return { token, viaCookie: false };
  }
  const cookies = parseCookies(req.headers.cookie);
  if (cookies.civictrack_token) {
    return { token: cookies.civictrack_token, viaCookie: true };
  }
  return { token: null, viaCookie: false };
}

export function authenticate(req: AuthenticatedRequest, res: Response, next: NextFunction): void {
  const { token, viaCookie } = extractTokenFromRequest(req);
  if (!token) {
    res.status(401).json({ success: false, message: 'Authentication required. Please sign in.' });
    return;
  }

  // CSRF defense for cookie-authenticated state-changing requests
  const mutating = ['POST', 'PUT', 'PATCH', 'DELETE'].includes(req.method.toUpperCase());
  if (viaCookie && mutating) {
    const requestedWith = req.headers['x-requested-with'];
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    let originValid = false;
    if (origin && host) {
      try {
        const parsed = new URL(origin);
        originValid = parsed.host === host;
      } catch {
        originValid = false;
      }
    }
    if (requestedWith !== 'XMLHttpRequest' && !originValid) {
      res.status(403).json({ success: false, message: 'Invalid request origin.' });
      return;
    }
  }

  try {
    const payload = verifyAuthToken(token);
    const user = db.findUserById(payload.sub);
    if (!user) {
      res.status(401).json({ success: false, message: 'Session account no longer exists.' });
      return;
    }
    if (user.accountStatus !== 'ACTIVE') {
      res.status(403).json({ success: false, message: 'Account has been deactivated. Contact an administrator.' });
      return;
    }
    req.authUser = user;
    next();
  } catch {
    res.status(401).json({ success: false, message: 'Session expired or invalid token. Please sign in again.' });
  }
}

export function requireRole(...roles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.authUser) {
      res.status(401).json({ success: false, message: 'Authentication required.' });
      return;
    }
    if (!roles.includes(req.authUser.role)) {
      res.status(403).json({ success: false, message: 'You do not have permission to perform this action.' });
      return;
    }
    next();
  };
}

export function requireString(val: unknown): string | null {
  if (typeof val !== 'string') return null;
  const trimmed = val.trim();
  return trimmed.length > 0 ? trimmed : null;
}
