// command: express-main-server
import dotenv from 'dotenv';
import express from 'express';
import cors from 'cors';
import fs from 'node:fs';
import path from 'node:path';
import { toNodeHandler } from 'better-auth/node';
import { auth } from './lib/auth.js';
import { prisma } from './lib/prisma.js';
import { checkStorageHealth } from './lib/storage.js';
import { publicRouter } from './routes/public.js';
import { surveyRouter } from './routes/survey.js';
import { adminRouter } from './routes/admin.js';

dotenv.config({ path: '.env.local' });
dotenv.config();

const app = express();
const port = Number(process.env.PORT) || 3001;

app.use(
  cors({
    origin: process.env.CLIENT_ORIGIN || 'http://localhost:5173',
    credentials: true,
  })
);

// Better Auth handler WAJIB dipasang sebelum express.json() (Express v5 wildcard: *splat)
app.all('/api/auth/*splat', toNodeHandler(auth));

app.use(express.json());

app.get('/api/health', async (_req, res) => {
  try {
    await prisma.$queryRaw`SELECT 1`;
    const storageOk = await checkStorageHealth().catch(() => false);
    res.json({ ok: true, postgres: true, objectStorage: storageOk });
  } catch (err: unknown) {
    res.status(500).json({ ok: false, error: err instanceof Error ? err.message : 'Healthcheck failed' });
  }
});

app.use('/api/public', publicRouter);
app.use('/api/admin', adminRouter);
app.use('/api', surveyRouter);

const distDir = path.resolve(process.cwd(), 'dist');
if (!process.env.VERCEL && fs.existsSync(distDir)) {
  app.use(express.static(distDir));
  app.get('/{*splat}', (_req, res) => {
    res.sendFile(path.join(distDir, 'index.html'));
  });
}

if (!process.env.VERCEL) {
  app.listen(port, () => {
    console.log(`UISB Survey Server running on http://localhost:${port}`);
  });
}

export default app;
