import fs from 'node:fs';
import path from 'node:path';
import crypto from 'node:crypto';
import multer from 'multer';
import type { Express, Request, Response } from 'express';

const UPLOAD_DIR = path.resolve(process.cwd(), process.env.UPLOAD_DIR || 'uploads');
fs.mkdirSync(UPLOAD_DIR, { recursive: true });

const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const ALLOWED_EXTENSIONS = new Set(['.jpg', '.jpeg', '.png', '.webp']);

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    fs.mkdirSync(UPLOAD_DIR, { recursive: true });
    cb(null, UPLOAD_DIR);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    const safeExt = ALLOWED_EXTENSIONS.has(ext) ? ext : '.jpg';
    cb(null, `issue-${Date.now()}-${crypto.randomUUID().slice(0, 8)}${safeExt}`);
  },
});

export const uploadIssueImages = multer({
  storage,
  limits: {
    fileSize: 5 * 1024 * 1024,
    files: 4,
  },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase();
    if (!ALLOWED_MIME_TYPES.has(file.mimetype) || !ALLOWED_EXTENSIONS.has(ext)) {
      cb(new Error('Only JPG, PNG, and WEBP image files under 5MB are allowed.'));
      return;
    }
    cb(null, true);
  },
});

export function registerUploadStaticRoute(app: Express): void {
  app.get('/uploads/:filename', (req: Request, res: Response) => {
    const rawName = req.params.filename;
    if (!rawName || typeof rawName !== 'string') {
      res.status(400).json({ success: false, message: 'Invalid filename.' });
      return;
    }
    const cleanName = path.basename(rawName);
    const resolved = path.resolve(UPLOAD_DIR, cleanName);
    if (!resolved.startsWith(UPLOAD_DIR + path.sep)) {
      res.status(403).json({ success: false, message: 'Invalid file path.' });
      return;
    }
    if (!fs.existsSync(resolved)) {
      res.status(404).json({ success: false, message: 'File not found.' });
      return;
    }
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.sendFile(resolved);
  });
}
