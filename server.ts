import express from 'express';
import path from 'path';
import { fileURLToPath } from 'url';
import { verifyAdminRequest } from './api/_lib/adminToken.js';
import { getAiStatus, scanGuestPhoto, transcribeGuestAudio } from './api/_lib/guestAi.js';
import { createMediaUploadPermission, deleteMediaFile, getMediaStoreStatus } from './api/_lib/mediaStore.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const isProduction = process.env.NODE_ENV === 'production';

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '12mb' }));

  // Local copies of the Vercel functions in /api (same logic, shared in api/_lib/guestAi.ts)
  app.get('/api/ai-status', (_req, res) => {
    const { status, body } = getAiStatus();
    res.status(status).json(body);
  });

  app.post('/api/scan-guest-photo', async (req, res) => {
    const adminCheck = await verifyAdminRequest(req.headers.authorization);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json(adminCheck.body);
      return;
    }
    const { status, body } = await scanGuestPhoto(req.body);
    res.status(status).json(body);
  });

  app.post('/api/transcribe-guest-audio', async (req, res) => {
    const adminCheck = await verifyAdminRequest(req.headers.authorization);
    if (!adminCheck.ok) {
      res.status(adminCheck.status).json(adminCheck.body);
      return;
    }
    const { status, body } = await transcribeGuestAudio(req.body);
    res.status(status).json(body);
  });

  // Free photo & video storage (Vercel Blob) — same logic as api/media.ts
  app.get('/api/media', (_req, res) => {
    const { status, body } = getMediaStoreStatus();
    res.status(status).json(body);
  });

  app.post('/api/media', async (req, res) => {
    const { status, body } = await createMediaUploadPermission(req.headers.authorization, req.body, req);
    res.status(status).json(body);
  });

  app.delete('/api/media', async (req, res) => {
    const { status, body } = await deleteMediaFile(req.headers.authorization, req.body);
    res.status(status).json(body);
  });

  // =========================================================================
  // 3. VITE MIDDLEWARE (DEV) OR STATIC DIST (PRODUCTION)
  // =========================================================================
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get(/.*/, (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Royal Bugis Wedding server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
