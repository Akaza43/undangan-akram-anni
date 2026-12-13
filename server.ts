import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import path from 'node:path';
import scanImageHandler from './api/guests/scan-image.js';
import waGatewayHandler from './api/wa-gateway/send.js';

// Server lokal. Di Vercel, berkas di folder /api berjalan langsung sebagai Vercel Functions.
const isProd =
  process.env.NODE_ENV === 'production' || process.argv.includes('--production');
const port = Number(process.env.PORT || 3000);

const app = express();
app.disable('x-powered-by');
app.use(express.json({ limit: '10mb' }));
app.all('/api/guests/scan-image', scanImageHandler);
app.all('/api/wa-gateway/send', waGatewayHandler);
app.use('/api', (_req: Request, res: Response) => {
  res.status(404).json({ error: 'Endpoint tidak ditemukan.' });
});

if (isProd) {
  const distDir = path.resolve(process.cwd(), 'dist');
  app.use(express.static(distDir));
  app.get('*', (_req: Request, res: Response) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
} else {
  const { createServer } = await import('vite');
  const vite = await createServer({
    server: { middlewareMode: true },
    appType: 'spa',
  });
  app.use(vite.middlewares);
}

app.listen(port, '0.0.0.0', () => {
  console.info(`Server berjalan di http://localhost:${port}`);
});
