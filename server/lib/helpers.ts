// command: server-domain-helpers
import { hashPassword } from 'better-auth/crypto';
import { prisma } from './prisma.js';
import { auth } from './auth.js';

export function normalizeTglLahir(val: unknown): string {
  if (!val) return 'password123';
  if (val instanceof Date) {
    const d = String(val.getDate()).padStart(2, '0');
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const y = val.getFullYear();
    return `${d}${m}${y}`;
  }
  const str = String(val).trim();
  const ymdMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    return `${ymdMatch[3].padStart(2, '0')}${ymdMatch[2].padStart(2, '0')}${ymdMatch[1]}`;
  }
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[1].padStart(2, '0')}${dmyMatch[2].padStart(2, '0')}${dmyMatch[3]}`;
  }
  const cleaned = str.replace(/[^a-zA-Z0-9]/g, '');
  return cleaned || 'password123';
}

export async function getStudentSurveyStatus(studentId: string, prodiId: string, periodId: string | null) {
  if (!periodId) {
    return { kampusCompleted: false, totalLecturers: 0, completedLecturers: 0, allCompleted: false };
  }

  const [lecturers, submissions] = await Promise.all([
    prisma.lecturer.findMany({
      where: { OR: [{ isMku: true }, { prodiId }] },
      select: { id: true },
    }),
    prisma.submission.findMany({
      where: { studentId, periodId },
      select: { formType: true, lecturerId: true },
    }),
  ]);

  const kampusCompleted = submissions.some((s) => s.formType === 'kampus');
  const completedLecturerIds = new Set(
    submissions.filter((s) => s.formType === 'dosen' && s.lecturerId).map((s) => s.lecturerId!)
  );
  const completedLecturers = lecturers.filter((l) => completedLecturerIds.has(l.id)).length;
  const totalLecturers = lecturers.length;
  const allCompleted = kampusCompleted && (totalLecturers === 0 || completedLecturers >= totalLecturers);

  return { kampusCompleted, totalLecturers, completedLecturers, allCompleted };
}

export async function ensureProdi(prodiNama: string) {
  const cleanName = prodiNama.trim();
  const existing = await prisma.prodi.findFirst({
    where: { nama: { equals: cleanName, mode: 'insensitive' } },
  });
  if (existing) return existing;
  return prisma.prodi.create({ data: { nama: cleanName } });
}

export async function upsertStudentWithAuth(params: {
  nim: string;
  nama: string;
  tglLahir?: unknown;
  prodiNama: string;
}) {
  const nim = params.nim.trim();
  const nama = params.nama.trim();
  const prodi = await ensureProdi(params.prodiNama);
  const passwordPlain = params.tglLahir ? normalizeTglLahir(params.tglLahir) : 'password123';
  const syntheticEmail = `${nim}@student.uisb.ac.id`;

  let user = await prisma.user.findUnique({ where: { username: nim } });

  if (!user) {
    const signUpRes = await auth.api.signUpEmail({
      body: {
        email: syntheticEmail,
        password: passwordPlain,
        name: nama,
        username: nim,
      },
    });
    user = await prisma.user.findUnique({ where: { id: signUpRes.user.id } });
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { name: nama },
    });
    if (params.tglLahir) {
      const hashedPassword = await hashPassword(passwordPlain);
      await prisma.account.updateMany({
        where: { userId: user.id, providerId: 'credential' },
        data: { password: hashedPassword },
      });
    }
  }

  return prisma.student.upsert({
    where: { nim },
    update: {
      nama,
      tglLahir: passwordPlain,
      prodiId: prodi.id,
      userId: user?.id,
      isActivated: true,
    },
    create: {
      nim,
      nama,
      tglLahir: passwordPlain,
      prodiId: prodi.id,
      userId: user?.id,
      isActivated: true,
    },
  });
}

export async function upsertTendikWithAuth(params: {
  nip: string;
  nama: string;
  tglLahir?: unknown;
  unit?: string;
}) {
  const nip = params.nip.trim();
  const nama = params.nama.trim();
  const unit = params.unit?.trim() || undefined;
  const passwordPlain = params.tglLahir ? normalizeTglLahir(params.tglLahir) : 'password123';
  const syntheticEmail = `${nip}@tendik.uisb.ac.id`;

  let user = await prisma.user.findUnique({ where: { username: nip } });

  if (!user) {
    const signUpRes = await auth.api.signUpEmail({
      body: {
        email: syntheticEmail,
        password: passwordPlain,
        name: nama,
        username: nip,
      },
    });
    user = await prisma.user.update({
      where: { id: signUpRes.user.id },
      data: { role: 'tendik' },
    });
  } else {
    await prisma.user.update({
      where: { id: user.id },
      data: { name: nama, role: 'tendik' },
    });
    if (params.tglLahir) {
      const hashedPassword = await hashPassword(passwordPlain);
      await prisma.account.updateMany({
        where: { userId: user.id, providerId: 'credential' },
        data: { password: hashedPassword },
      });
    }
  }

  return prisma.tendik.upsert({
    where: { nip },
    update: {
      nama,
      tglLahir: passwordPlain,
      unit,
      userId: user?.id,
      isActivated: true,
    },
    create: {
      nip,
      nama,
      tglLahir: passwordPlain,
      unit,
      userId: user?.id,
      isActivated: true,
    },
  });
}

export async function upsertLecturer(
  nama: string,
  prodiNama: string,
  nip?: string,
  tglLahir?: unknown
) {
  const cleanNama = nama.trim();
  const cleanProdi = prodiNama.trim();
  const cleanNip = nip?.trim() || undefined;
  const isMku = cleanProdi.toLowerCase() === 'mku' || cleanProdi.toLowerCase() === 'umum';
  const prodi = isMku ? null : await ensureProdi(cleanProdi);

  let userId: string | undefined;
  let passwordPlain: string | undefined;

  if (cleanNip) {
    passwordPlain = tglLahir ? normalizeTglLahir(tglLahir) : 'password123';
    const syntheticEmail = `${cleanNip}@dosen.uisb.ac.id`;
    let user = await prisma.user.findUnique({ where: { username: cleanNip } });

    if (!user) {
      const signUpRes = await auth.api.signUpEmail({
        body: {
          email: syntheticEmail,
          password: passwordPlain,
          name: cleanNama,
          username: cleanNip,
        },
      });
      user = await prisma.user.update({
        where: { id: signUpRes.user.id },
        data: { role: 'dosen' },
      });
    } else {
      await prisma.user.update({
        where: { id: user.id },
        data: { name: cleanNama, role: 'dosen' },
      });
      if (tglLahir) {
        const hashedPassword = await hashPassword(passwordPlain);
        await prisma.account.updateMany({
          where: { userId: user.id, providerId: 'credential' },
          data: { password: hashedPassword },
        });
      }
    }
    userId = user.id;
  }

  const existing = cleanNip
    ? await prisma.lecturer.findFirst({
        where: {
          OR: [
            { nip: cleanNip },
            { nama: { equals: cleanNama, mode: 'insensitive' } },
          ],
        },
      })
    : await prisma.lecturer.findFirst({
        where: { nama: { equals: cleanNama, mode: 'insensitive' } },
      });

  if (existing) {
    return prisma.lecturer.update({
      where: { id: existing.id },
      data: {
        nama: cleanNama,
        prodiId: prodi?.id ?? null,
        isMku,
        ...(cleanNip ? { nip: cleanNip } : {}),
        ...(passwordPlain ? { tglLahir: passwordPlain } : {}),
        ...(userId ? { userId } : {}),
      },
    });
  }

  return prisma.lecturer.create({
    data: {
      nama: cleanNama,
      nip: cleanNip,
      tglLahir: passwordPlain,
      prodiId: prodi?.id ?? null,
      isMku,
      userId,
    },
  });
}
