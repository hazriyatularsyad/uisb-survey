// command: express-admin-routes
import { Router } from 'express';
import multer from 'multer';
import * as XLSX from 'xlsx';
import { prisma } from '../lib/prisma.js';
import { uploadAssetToStorage } from '../lib/storage.js';
import { requireAdmin } from '../middleware/auth.js';
import { getStudentSurveyStatus, upsertStudentWithAuth, upsertTendikWithAuth, upsertLecturer } from '../lib/helpers.js';

export const adminRouter = Router();
const upload = multer({ storage: multer.memoryStorage() });

adminRouter.use(requireAdmin);

adminRouter.get('/periods', async (_req, res) => {
  const periods = await prisma.period.findMany({ orderBy: { createdAt: 'desc' } });
  res.json(periods);
});

adminRouter.post('/periods', async (req, res) => {
  const { nama } = req.body as { nama?: string };
  if (!nama?.trim()) {
    res.status(400).json({ error: 'Nama periode wajib diisi.' });
    return;
  }
  const period = await prisma.period.create({ data: { nama: nama.trim(), isActive: false } });
  res.json(period);
});

adminRouter.post('/periods/:id/activate', async (req, res) => {
  const { id } = req.params;
  await prisma.$transaction([
    prisma.period.updateMany({ data: { isActive: false } }),
    prisma.period.update({ where: { id }, data: { isActive: true } }),
  ]);
  res.json({ success: true });
});

adminRouter.get('/questions', async (_req, res) => {
  const active = await prisma.period.findFirst({ where: { isActive: true } });
  const questions = await prisma.question.findMany({
    where: active ? { periodId: active.id } : undefined,
    orderBy: [{ formType: 'asc' }, { urutan: 'asc' }],
  });
  res.json(questions);
});

adminRouter.post('/questions', async (req, res) => {
  const q = req.body as {
    id?: string;
    periodId: string;
    formType: string;
    kategori?: string | null;
    targetRoles?: string[];
    teks: string;
    tipe: string;
    wajib: boolean;
    urutan: number;
    aktif: boolean;
  };

  const kategoriVal = q.formType === 'kampus' ? q.kategori || null : null;
  const targetRolesVal =
    Array.isArray(q.targetRoles) && q.targetRoles.length > 0
      ? q.targetRoles
      : ['mahasiswa', 'dosen', 'tendik'];

  if (q.id) {
    const updated = await prisma.question.update({
      where: { id: q.id },
      data: {
        periodId: q.periodId,
        formType: q.formType,
        kategori: kategoriVal,
        targetRoles: targetRolesVal,
        teks: q.teks,
        tipe: q.tipe,
        wajib: q.wajib,
        urutan: q.urutan,
        aktif: q.aktif,
      },
    });
    res.json(updated);
    return;
  }

  const created = await prisma.question.create({
    data: {
      periodId: q.periodId,
      formType: q.formType,
      kategori: kategoriVal,
      targetRoles: targetRolesVal,
      teks: q.teks,
      tipe: q.tipe,
      wajib: q.wajib,
      urutan: q.urutan,
      aktif: q.aktif,
    },
  });
  res.json(created);
});

adminRouter.get('/monitoring', async (_req, res) => {
  const active = await prisma.period.findFirst({ where: { isActive: true }, select: { id: true } });
  const [students, lecturers, tendiks, submissions] = await Promise.all([
    prisma.student.findMany({
      include: { prodi: true },
      orderBy: { nim: 'asc' },
    }),
    prisma.lecturer.findMany({
      include: { prodi: true },
      orderBy: { nama: 'asc' },
    }),
    prisma.tendik.findMany({
      orderBy: { nip: 'asc' },
    }),
    active
      ? prisma.submission.findMany({
          where: { periodId: active.id },
          select: { studentId: true, userId: true, formType: true, lecturerId: true },
        })
      : Promise.resolve([]),
  ]);

  const submittedUserIds = new Set(
    submissions.map((s) => s.userId).filter((id): id is string => Boolean(id))
  );

  const subsByStudent = new Map<string, { kampus: boolean; lecturerIds: Set<string> }>();
  for (const sub of submissions) {
    if (!sub.studentId) continue;
    let entry = subsByStudent.get(sub.studentId);
    if (!entry) {
      entry = { kampus: false, lecturerIds: new Set() };
      subsByStudent.set(sub.studentId, entry);
    }
    if (sub.formType === 'kampus') entry.kampus = true;
    if (sub.formType === 'dosen' && sub.lecturerId) entry.lecturerIds.add(sub.lecturerId);
  }

  const studentList = students.map((s) => {
    const relevantLecturers = lecturers.filter((l) => l.isMku || l.prodiId === s.prodiId);
    const sub = subsByStudent.get(s.id);
    const kampusCompleted = sub?.kampus ?? false;
    const completedLecturers = sub
      ? relevantLecturers.filter((l) => sub.lecturerIds.has(l.id)).length
      : 0;
    const totalLecturers = relevantLecturers.length;
    const allCompleted =
      Boolean(active) && kampusCompleted && (totalLecturers === 0 || completedLecturers >= totalLecturers);

    return {
      role: 'mahasiswa' as const,
      student: {
        id: s.id,
        nim: s.nim,
        nama: s.nama,
        tglLahir: s.tglLahir ?? undefined,
        prodiId: s.prodiId,
        prodiNama: s.prodi.nama,
        isActivated: s.isActivated,
      },
      status: {
        kampusCompleted,
        totalLecturers,
        completedLecturers,
        allCompleted,
      },
    };
  });

  const dosenList = lecturers
    .filter((l) => Boolean(l.nip))
    .map((l) => {
      const hasFilled = Boolean(active) && Boolean(l.userId) && submittedUserIds.has(l.userId!);
      return {
        role: 'dosen' as const,
        student: {
          id: l.id,
          nim: l.nip!,
          nama: l.nama,
          tglLahir: l.tglLahir ?? undefined,
          prodiId: l.prodiId ?? '',
          prodiNama: l.isMku ? 'MKU' : l.prodi?.nama ?? '-',
          isActivated: true,
        },
        status: {
          kampusCompleted: hasFilled,
          totalLecturers: 0,
          completedLecturers: 0,
          allCompleted: hasFilled,
        },
      };
    });

  const tendikList = tendiks.map((t) => {
    const hasFilled = Boolean(active) && Boolean(t.userId) && submittedUserIds.has(t.userId!);
    return {
      role: 'tendik' as const,
      student: {
        id: t.id,
        nim: t.nip,
        nama: t.nama,
        tglLahir: t.tglLahir ?? undefined,
        prodiId: '',
        prodiNama: t.unit || 'Tendik',
        isActivated: t.isActivated,
      },
      status: {
        kampusCompleted: hasFilled,
        totalLecturers: 0,
        completedLecturers: 0,
        allCompleted: hasFilled,
      },
    };
  });

  res.json([...studentList, ...dosenList, ...tendikList]);
});

adminRouter.post('/import/students-csv', async (req, res) => {
  const { csvText } = req.body as { csvText?: string };
  if (!csvText?.trim()) {
    res.status(400).json({ imported: 0, failed: 1, errors: ['CSV kosong.'] });
    return;
  }

  const lines = csvText.trim().split('\n').slice(1);
  let imported = 0;
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s?.trim());
    let nim = '';
    let nama = '';
    let tglLahir: string | undefined;
    let prodiNama = '';

    if (parts.length >= 4) {
      [nim, nama, tglLahir, prodiNama] = parts;
    } else if (parts.length === 3) {
      [nim, nama, prodiNama] = parts;
    }

    if (!nim || !nama || !prodiNama) {
      errors.push(`Baris ${i + 2}: format tidak lengkap (nim, nama, tgl lahir, prodi)`);
      continue;
    }

    try {
      await upsertStudentWithAuth({ nim, nama, tglLahir, prodiNama });
      imported++;
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : 'Gagal menyimpan mahasiswa';
      errors.push(`Baris ${i + 2}: ${msg}`);
    }
  }

  res.json({ imported, failed: errors.length, errors });
});

adminRouter.post('/import/students-excel', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ imported: 0, failed: 1, errors: ['File Excel tidak ditemukan.'] });
    return;
  }

  try {
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer' });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });

    if (rows.length <= 1) {
      res.json({ imported: 0, failed: 0, errors: ['File Excel tidak memiliki data.'] });
      return;
    }

    let imported = 0;
    const errors: string[] = [];
    const validRows: { rowNum: number; nim: string; nama: string; tglLahir: unknown; prodiNama: string }[] = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0) continue;
      const nim = String(row[0] || '').trim();
      const nama = String(row[1] || '').trim();
      const rawTgl = row[2];
      const prodiNama = String(row[3] || '').trim();

      if (!nim || !nama || !prodiNama) {
        errors.push(`Baris ${i + 1}: Kolom NIM, Nama, atau Prodi kosong.`);
        continue;
      }
      validRows.push({ rowNum: i + 1, nim, nama, tglLahir: rawTgl, prodiNama });
    }

    // Proses paralel per batch (10 baris sekaligus) agar jauh lebih cepat
    const BATCH_SIZE = 10;
    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const batch = validRows.slice(i, i + BATCH_SIZE);
      const results = await Promise.allSettled(
        batch.map((r) => upsertStudentWithAuth({ nim: r.nim, nama: r.nama, tglLahir: r.tglLahir, prodiNama: r.prodiNama }))
      );
      results.forEach((res, idx) => {
        if (res.status === 'fulfilled') {
          imported++;
        } else {
          const msg = res.reason instanceof Error ? res.reason.message : 'Gagal menyimpan baris';
          errors.push(`Baris ${batch[idx].rowNum}: ${msg}`);
        }
      });
    }

    await uploadAssetToStorage(
      `imports/students-${Date.now()}.xlsx`,
      req.file.buffer,
      req.file.mimetype || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ).catch(() => false);

    res.json({ imported, failed: errors.length, errors });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal membaca file Excel.';
    res.status(500).json({ imported: 0, failed: 1, errors: [msg] });
  }
});

adminRouter.post('/import/lecturers-csv', async (req, res) => {
  const { csvText } = req.body as { csvText?: string };
  if (!csvText?.trim()) {
    res.status(400).json({ imported: 0, failed: 1, errors: ['CSV kosong.'] });
    return;
  }

  const lines = csvText.trim().split('\n').slice(1);
  let imported = 0;
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    const parts = lines[i].split(',').map((s) => s?.trim());
    let nip: string | undefined;
    let nama = '';
    let tglLahir: string | undefined;
    let prodiNama = '';

    if (parts.length >= 4) {
      [nip, nama, tglLahir, prodiNama] = parts;
    } else {
      [nama, prodiNama] = parts;
    }

    if (!nama || !prodiNama) {
      errors.push(`Baris ${i + 2}: format tidak lengkap (nip,nama,tgl_lahir,prodi atau nama,prodi)`);
      continue;
    }
    await upsertLecturer(nama, prodiNama, nip, tglLahir);
    imported++;
  }

  res.json({ imported, failed: errors.length, errors });
});

adminRouter.post('/import/lecturers-excel', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ imported: 0, failed: 1, errors: ['File Excel tidak ditemukan.'] });
    return;
  }

  try {
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const sheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(sheet, { header: 1 });

    if (rows.length <= 1) {
      res.json({ imported: 0, failed: 0, errors: ['File Excel tidak memiliki data.'] });
      return;
    }

    let imported = 0;
    const errors: string[] = [];
    const validRows: { nama: string; prodiNama: string; nip?: string; tglLahir?: unknown }[] = [];

    for (let i = 1; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0) continue;

      let nip: string | undefined;
      let nama = '';
      let rawTgl: unknown;
      let prodiNama = '';

      if (row.length >= 4) {
        nip = String(row[0] || '').trim() || undefined;
        nama = String(row[1] || '').trim();
        rawTgl = row[2];
        prodiNama = String(row[3] || '').trim();
      } else {
        nama = String(row[0] || '').trim();
        prodiNama = String(row[1] || '').trim();
      }

      if (!nama || !prodiNama) {
        errors.push(`Baris ${i + 1}: Kolom Nama atau Prodi kosong.`);
        continue;
      }
      validRows.push({ nama, prodiNama, nip, tglLahir: rawTgl });
    }

    const BATCH_SIZE = 15;
    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const batch = validRows.slice(i, i + BATCH_SIZE);
      await Promise.all(batch.map((r) => upsertLecturer(r.nama, r.prodiNama, r.nip, r.tglLahir)));
      imported += batch.length;
    }

    await uploadAssetToStorage(
      `imports/lecturers-${Date.now()}.xlsx`,
      req.file.buffer,
      req.file.mimetype || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ).catch(() => false);

    res.json({ imported, failed: errors.length, errors });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal membaca file Excel.';
    res.status(500).json({ imported: 0, failed: 1, errors: [msg] });
  }
});

adminRouter.post('/import/tendik', async (req, res) => {
  const { csvText } = req.body as { csvText?: string };
  if (!csvText?.trim()) {
    res.status(400).json({ imported: 0, failed: 1, errors: ['Data CSV kosong.'] });
    return;
  }

  const lines = csvText.trim().split('\n').map((l) => l.trim()).filter(Boolean);
  let imported = 0;
  const errors: string[] = [];

  for (let i = 0; i < lines.length; i++) {
    if (i === 0 && lines[i].toLowerCase().includes('nip')) continue;
    const parts = lines[i].split(',').map((s) => s?.trim());
    const nip = parts[0] || '';
    const nama = parts[1] || '';
    let tglLahir = '';
    let unit = '';
    if (parts.length >= 4) {
      tglLahir = parts[2] || '';
      unit = parts[3] || '';
    } else {
      tglLahir = parts[2] || '';
    }

    if (!nip || !nama) {
      errors.push(`Baris ${i + 1}: Format tidak valid (wajib: nip,nama,tgl_lahir[,unit]).`);
      continue;
    }

    try {
      await upsertTendikWithAuth({ nip, nama, tglLahir, unit });
      imported++;
    } catch (err: unknown) {
      errors.push(`Baris ${i + 1}: ${err instanceof Error ? err.message : 'Gagal menyimpan'}`);
    }
  }

  res.json({ imported, failed: errors.length, errors });
});

adminRouter.post('/import/tendik/excel', upload.single('file'), async (req, res) => {
  if (!req.file) {
    res.status(400).json({ imported: 0, failed: 1, errors: ['File Excel tidak ditemukan.'] });
    return;
  }

  try {
    const workbook = XLSX.read(req.file.buffer, { type: 'buffer', cellDates: true });
    const firstSheet = workbook.Sheets[workbook.SheetNames[0]];
    const rows = XLSX.utils.sheet_to_json<unknown[]>(firstSheet, { header: 1 });

    let imported = 0;
    const errors: string[] = [];
    const validRows: { nip: string; nama: string; tglLahir: unknown; unit?: string }[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      if (!row || row.length === 0) continue;
      if (i === 0 && String(row[0] || '').toLowerCase().includes('nip')) continue;

      const nip = String(row[0] || '').trim();
      const nama = String(row[1] || '').trim();
      const rawTgl = row[2];
      const unit = String(row[3] || '').trim() || undefined;

      if (!nip || !nama) {
        errors.push(`Baris ${i + 1}: Kolom NIP atau Nama kosong.`);
        continue;
      }

      validRows.push({ nip, nama, tglLahir: rawTgl, unit });
    }

    const BATCH_SIZE = 10;
    for (let i = 0; i < validRows.length; i += BATCH_SIZE) {
      const batch = validRows.slice(i, i + BATCH_SIZE);
      await Promise.all(
        batch.map((r) => upsertTendikWithAuth({ nip: r.nip, nama: r.nama, tglLahir: r.tglLahir, unit: r.unit }))
      );
      imported += batch.length;
    }

    await uploadAssetToStorage(
      `imports/tendik-${Date.now()}.xlsx`,
      req.file.buffer,
      req.file.mimetype || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
    ).catch(() => false);

    res.json({ imported, failed: errors.length, errors });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : 'Gagal membaca file Excel.';
    res.status(500).json({ imported: 0, failed: 1, errors: [msg] });
  }
});

adminRouter.get('/export/submissions', async (_req, res) => {
  const submissions = await prisma.submission.findMany({
    include: {
      student: { include: { prodi: true } },
      user: true,
      lecturer: true,
      answers: { include: { question: true } },
    },
    orderBy: { submittedAt: 'desc' },
  });

  const rows = ['submission_id,username_nim,nama_responden,prodi_role,form_type,dosen,submitted_at,pertanyaan,nilai,teks'];
  for (const s of submissions) {
    for (const a of s.answers) {
      const escapeCsv = (val: string | null | undefined) =>
        `"${String(val ?? '').replace(/"/g, '""')}"`;
      rows.push(
        [
          s.id,
          s.student?.nim ?? s.user?.username ?? '',
          escapeCsv(s.student?.nama ?? s.user?.name ?? ''),
          escapeCsv(s.student?.prodi.nama ?? s.user?.role ?? ''),
          s.formType,
          escapeCsv(s.lecturer?.nama ?? ''),
          s.submittedAt.toISOString(),
          escapeCsv(a.question.teks),
          a.nilai ?? '',
          escapeCsv(a.teks),
        ].join(',')
      );
    }
  }

  const csvContent = rows.join('\n');
  await uploadAssetToStorage(
    `exports/submissions-${Date.now()}.csv`,
    csvContent,
    'text/csv'
  ).catch(() => false);

  res.type('text/csv').send(csvContent);
});

adminRouter.delete('/students/:id/submissions', async (req, res) => {
  const { id } = req.params;
  const active = await prisma.period.findFirst({ where: { isActive: true } });
  if (active) {
    await prisma.submission.deleteMany({
      where: { studentId: id, periodId: active.id },
    });
  }
  res.json({ success: true });
});

adminRouter.delete('/students/:id', async (req, res) => {
  const { id } = req.params;
  const student = await prisma.student.findUnique({ where: { id }, select: { userId: true } });
  if (!student) {
    res.status(404).json({ error: 'Mahasiswa tidak ditemukan.' });
    return;
  }
  await prisma.student.delete({ where: { id } });
  if (student.userId) {
    await prisma.user.delete({ where: { id: student.userId } }).catch(() => null);
  }
  res.json({ success: true });
});

adminRouter.delete('/periods/:id', async (req, res) => {
  const { id } = req.params;
  const period = await prisma.period.findUnique({ where: { id }, select: { isActive: true } });
  if (!period) {
    res.status(404).json({ error: 'Periode tidak ditemukan.' });
    return;
  }
  if (period.isActive) {
    res.status(400).json({ error: 'Tidak dapat menghapus periode yang sedang aktif.' });
    return;
  }
  await prisma.period.delete({ where: { id } });
  res.json({ success: true });
});

adminRouter.delete('/questions/:id', async (req, res) => {
  const { id } = req.params;
  await prisma.question.delete({ where: { id } });
  res.json({ success: true });
});

adminRouter.delete('/bulk-delete/:target', async (req, res) => {
  const { target } = req.params;
  if (target === 'mahasiswa') {
    const s = await prisma.student.deleteMany({});
    await prisma.user.deleteMany({ where: { role: 'student' } });
    res.json({ deleted: s.count });
    return;
  }
  if (target === 'dosen') {
    const l = await prisma.lecturer.deleteMany({});
    await prisma.user.deleteMany({ where: { role: 'dosen' } });
    res.json({ deleted: l.count });
    return;
  }
  if (target === 'tendik') {
    const t = await prisma.tendik.deleteMany({});
    await prisma.user.deleteMany({ where: { role: 'tendik' } });
    res.json({ deleted: t.count });
    return;
  }
  res.status(400).json({ error: 'Target tidak valid (pilih: mahasiswa, dosen, atau tendik).' });
});
