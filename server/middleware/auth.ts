// command: express-better-auth-middleware
import { Request, Response, NextFunction } from 'express';
import { fromNodeHeaders } from 'better-auth/node';
import { auth } from '../lib/auth.js';
import { prisma } from '../lib/prisma.js';

export interface AuthenticatedRequest extends Request {
  authSession?: {
    user: {
      id: string;
      name: string;
      email: string;
      username?: string | null;
      role?: string | null;
    };
  };
  currentStudent?: {
    id: string;
    nim: string;
    nama: string;
    prodiId: string;
    prodiNama: string;
  } | null;
}

export async function requireAuth(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  const session = await auth.api.getSession({
    headers: fromNodeHeaders(req.headers),
  });

  if (!session) {
    res.status(401).json({ error: 'Sesi tidak valid atau telah berakhir. Silakan login kembali.' });
    return;
  }

  req.authSession = session as AuthenticatedRequest['authSession'];

  if (session.user.role !== 'admin') {
    const student = await prisma.student.findUnique({
      where: { userId: session.user.id },
      include: { prodi: true },
    });
    req.currentStudent = student
      ? {
          id: student.id,
          nim: student.nim,
          nama: student.nama,
          prodiId: student.prodiId,
          prodiNama: student.prodi.nama,
        }
      : null;
  }

  next();
}

export async function requireAdmin(req: AuthenticatedRequest, res: Response, next: NextFunction) {
  await requireAuth(req, res, async () => {
    if (req.authSession?.user.role !== 'admin') {
      res.status(403).json({ error: 'Akses ditolak. Khusus administrator.' });
      return;
    }
    next();
  });
}
