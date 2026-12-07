import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express, { type NextFunction, type Request, type Response } from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const SESSION_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');
const FIXED_ADMIN_EMAIL = (process.env.ADMIN_EMAIL || 'admin@fitnesshome.io').trim().toLowerCase();

interface ClaimedAdmin {
  salt: string;
  hash: string;
  email: string;
}

let claimedAdmin: ClaimedAdmin | null = null;

function hashPasscode(passcode: string, salt?: string): { salt: string; hash: string } {
  const usedSalt = salt || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(passcode, usedSalt, 64).toString('hex');
  return { salt: usedSalt, hash: derived };
}

function timingSafeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function verifyPasscode(passcode: string): boolean {
  const envPasscode = process.env.ADMIN_PASSCODE?.trim();
  if (envPasscode) {
    return timingSafeEqualStr(passcode, envPasscode);
  }
  if (!claimedAdmin) return false;
  const candidate = hashPasscode(passcode, claimedAdmin.salt);
  return timingSafeEqualStr(candidate.hash, claimedAdmin.hash);
}

function signAdminToken(email: string): string {
  const payload = Buffer.from(
    JSON.stringify({
      sub: 'ADMIN-01',
      role: 'admin',
      email,
      iat: Date.now(),
      exp: Date.now() + 1000 * 60 * 60 * 12,
    })
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyAdminToken(token: string): { sub: string; role: string; email: string } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', SESSION_SECRET).update(payload).digest('base64url');
  if (!timingSafeEqualStr(sig, expectedSig)) return null;
  try {
    const parsed = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8'));
    if (!parsed || parsed.role !== 'admin' || typeof parsed.exp !== 'number' || parsed.exp < Date.now()) {
      return null;
    }
    return { sub: String(parsed.sub), role: 'admin', email: String(parsed.email || FIXED_ADMIN_EMAIL) };
  } catch {
    return null;
  }
}

function requireAdmin(req: Request, res: Response, next: NextFunction): void {
  const authHeader = req.headers.authorization || '';
  if (!authHeader.startsWith('Bearer ')) {
    res.status(401).json({ error: 'Administrator authentication required.' });
    return;
  }
  const token = authHeader.slice(7).trim();
  const session = verifyAdminToken(token);
  if (!session) {
    res.status(401).json({ error: 'Invalid or expired administrator session.' });
    return;
  }
  (req as Request & { admin?: { sub: string; role: string; email: string } }).admin = session;
  next();
}

async function startServer(): Promise<void> {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  app.get('/api/admin/status', (_req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    res.json({
      configured: envConfigured || claimedAdmin !== null,
      envManaged: envConfigured,
      claimed: claimedAdmin !== null,
    });
  });

  app.post('/api/admin/claim', (req: Request, res: Response) => {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(409).json({ error: 'Admin passcode is already managed via environment secrets.' });
      return;
    }
    if (claimedAdmin !== null) {
      res.status(409).json({ error: 'Admin passcode has already been claimed. Please sign in.' });
      return;
    }
    const { passcode, email } = (req.body || {}) as { passcode?: unknown; email?: unknown };
    const submittedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (submittedEmail !== FIXED_ADMIN_EMAIL) {
      res.status(401).json({ error: `Administrator email must be ${FIXED_ADMIN_EMAIL}.` });
      return;
    }
    if (typeof passcode !== 'string' || passcode.trim().length < 6) {
      res.status(400).json({ error: 'Passcode must be at least 6 characters.' });
      return;
    }
    const hashed = hashPasscode(passcode.trim());
    claimedAdmin = { ...hashed, email: FIXED_ADMIN_EMAIL };
    const token = signAdminToken(FIXED_ADMIN_EMAIL);
    res.json({
      ok: true,
      token,
      admin: { id: 'ADMIN-01', email: FIXED_ADMIN_EMAIL },
    });
  });

  app.post('/api/admin/login', (req: Request, res: Response) => {
    const envConfigured = Boolean(process.env.ADMIN_PASSCODE?.trim());
    if (!envConfigured && !claimedAdmin) {
      res.status(409).json({ error: 'Admin passcode not initialized yet. Claim your passcode first.' });
      return;
    }
    const { passcode, email } = (req.body || {}) as { passcode?: unknown; email?: unknown };
    const submittedEmail = typeof email === 'string' ? email.trim().toLowerCase() : '';
    if (submittedEmail !== FIXED_ADMIN_EMAIL) {
      res.status(401).json({ error: 'Incorrect administrator email.' });
      return;
    }
    if (typeof passcode !== 'string' || !passcode.trim()) {
      res.status(400).json({ error: 'Passcode is required.' });
      return;
    }
    if (!verifyPasscode(passcode.trim())) {
      res.status(401).json({ error: 'Incorrect administrator passcode.' });
      return;
    }
    const token = signAdminToken(FIXED_ADMIN_EMAIL);
    res.json({
      ok: true,
      token,
      admin: { id: 'ADMIN-01', email: FIXED_ADMIN_EMAIL },
    });
  });

  app.get('/api/admin/verify', requireAdmin, (req: Request, res: Response) => {
    const admin = (req as Request & { admin?: { sub: string; role: string; email: string } }).admin;
    res.json({ ok: true, admin });
  });

  app.post('/api/admin/change-passcode', requireAdmin, (req: Request, res: Response) => {
    if (process.env.ADMIN_PASSCODE?.trim()) {
      res.status(400).json({
        error: 'Admin passcode is configured via ADMIN_PASSCODE secret and must be updated in Secrets.',
      });
      return;
    }
    const { currentPasscode, newPasscode } = (req.body || {}) as {
      currentPasscode?: unknown;
      newPasscode?: unknown;
    };
    if (typeof currentPasscode !== 'string' || !verifyPasscode(currentPasscode.trim())) {
      res.status(401).json({ error: 'Current passcode is incorrect.' });
      return;
    }
    if (typeof newPasscode !== 'string' || newPasscode.trim().length < 6) {
      res.status(400).json({ error: 'New passcode must be at least 6 characters.' });
      return;
    }
    const hashed = hashPasscode(newPasscode.trim());
    claimedAdmin = {
      ...hashed,
      email: claimedAdmin?.email || 'admin@fitnesshome.io',
    };
    res.json({ ok: true });
  });

  const isProd = process.env.NODE_ENV === 'production';
  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req: Request, res: Response) => {
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server running on http://0.0.0.0:${PORT}`);
  });
}

startServer();
