import path from 'node:path';
import fs from 'node:fs';
import express, { NextFunction, Request, Response } from 'express';
import dotenv from 'dotenv';
import { createServer as createViteServer } from 'vite';
import { authRouter } from './server/routes/auth';
import { usersRouter } from './server/routes/users';
import { categoriesRouter } from './server/routes/categories';
import { reportsRouter } from './server/routes/reports';
import { notificationsRouter } from './server/routes/notifications';
import { dashboardRouter } from './server/routes/dashboard';
import { adminRouter } from './server/routes/admin';
import { registerUploadStaticRoute } from './server/upload';

dotenv.config();

const PORT = Number(process.env.PORT || 3000);

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Scoped CORS for same-origin and configured APP_URL (never wildcard on credentialed endpoints)
  app.use((req, res, next) => {
    const origin = req.headers.origin;
    const host = (req.headers['x-forwarded-host'] as string) || req.headers.host;
    const appUrl = process.env.APP_URL;

    let allowed = false;
    if (origin) {
      try {
        const parsedOrigin = new URL(origin);
        if (host && parsedOrigin.host === host) allowed = true;
        if (appUrl && origin === appUrl) allowed = true;
        if (parsedOrigin.hostname === 'localhost' || parsedOrigin.hostname === '127.0.0.1') {
          allowed = true;
        }
      } catch {
        allowed = false;
      }
    }

    if (allowed && origin) {
      res.setHeader('Access-Control-Allow-Origin', origin);
      res.setHeader('Access-Control-Allow-Credentials', 'true');
      res.setHeader('Access-Control-Allow-Methods', 'GET,POST,PUT,DELETE,OPTIONS');
      res.setHeader(
        'Access-Control-Allow-Headers',
        'Content-Type, Authorization, X-Requested-With'
      );
      res.setHeader('Vary', 'Origin');
    }

    if (req.method === 'OPTIONS') {
      res.status(204).end();
      return;
    }
    next();
  });

  app.use(express.json({ limit: '2mb' }));
  app.use(express.urlencoded({ extended: true }));

  app.get('/api/health', (_req, res) => {
    res.json({ success: true, status: 'UP', service: 'CivicTrack API' });
  });

  app.use('/api/auth', authRouter);
  app.use('/api/users', usersRouter);
  app.use('/api/categories', categoriesRouter);
  app.use('/api/reports', reportsRouter);
  app.use('/api/notifications', notificationsRouter);
  app.use('/api/dashboard', dashboardRouter);
  app.use('/api/admin', adminRouter);

  registerUploadStaticRoute(app);

  // Centralized API error handler
  app.use('/api', (err: Error, _req: Request, res: Response, _next: NextFunction) => {
    res.status(500).json({
      success: false,
      message: err.message || 'An unexpected server error occurred.',
    });
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`CivicTrack server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start CivicTrack server:', err);
  process.exit(1);
});
