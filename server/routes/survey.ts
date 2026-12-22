// command: express-survey-routes
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';
import { requireAuth, AuthenticatedRequest } from '../middleware/auth.js';
import { getStudentSurveyStatus } from '../lib/helpers.js';

export const surveyRouter = Router();

surveyRouter.use(requireAuth);

surveyRouter.get('/me', (req: AuthenticatedRequest, res) => {
  const role = req.authSession?.user.role;
  if (role === 'admin') {
    res.json({ isAdmin: true });
    return;
  }
  if (role === 'dosen' || role === 'tendik') {
    res.json({
      staffUser: {
        id: req.authSession!.user.id,
        name: req.authSession!.user.name,
        username: req.authSession!.user.username,
        role,
      },
    });
    return;
  }
  res.json({ student: req.currentStudent || undefined });
});

surveyRouter.get('/periods/active', async (_req, res) => {
  const active = await prisma.period.findFirst({ where: { isActive: true } });
  res.json(active);
});

surveyRouter.get('/questions', async (req: AuthenticatedRequest, res) => {
  const formType = String(req.query.formType || 'kampus');
  const active = await prisma.period.findFirst({ where: { isActive: true } });
  if (!active) {
    res.json([]);
    return;
  }
  const role = req.authSession?.user.role;
  const respondentRole = role === 'dosen' || role === 'tendik' ? role : 'mahasiswa';

  const questions = await prisma.question.findMany({
    where: {
      periodId: active.id,
      formType,
      aktif: true,
      ...(role !== 'admin' ? { targetRoles: { has: respondentRole } } : {}),
    },
    orderBy: { urutan: 'asc' },
  });
  res.json(questions);
});

surveyRouter.get('/lecturers', async (req: AuthenticatedRequest, res) => {
  const student = req.currentStudent;
  if (!student) {
    res.status(400).json({ error: 'Akun mahasiswa tidak ditemukan.' });
    return;
  }
  const active = await prisma.period.findFirst({ where: { isActive: true } });
  const lecturers = await prisma.lecturer.findMany({
    where: { OR: [{ isMku: true }, { prodiId: student.prodiId }] },
    orderBy: { nama: 'asc' },
  });

  const submissions = active
    ? await prisma.submission.findMany({
        where: { studentId: student.id, periodId: active.id, formType: 'dosen' },
        select: { lecturerId: true },
      })
    : [];
  const completedIds = new Set(submissions.map((s) => s.lecturerId).filter(Boolean));

  res.json(
    lecturers.map((lecturer) => ({
      lecturer: {
        id: lecturer.id,
        nama: lecturer.nama,
        prodiId: lecturer.prodiId ?? undefined,
        isMku: lecturer.isMku,
      },
      completed: completedIds.has(lecturer.id),
    }))
  );
});

surveyRouter.get('/survey-status', async (req: AuthenticatedRequest, res) => {
  const active = await prisma.period.findFirst({ where: { isActive: true } });
  const role = req.authSession?.user.role;

  if (role === 'dosen' || role === 'tendik') {
    const kampusCompleted = active
      ? Boolean(
          await prisma.submission.findFirst({
            where: { userId: req.authSession!.user.id, periodId: active.id, formType: 'kampus' },
            select: { id: true },
          })
        )
      : false;
    res.json({
      kampusCompleted,
      totalLecturers: 0,
      completedLecturers: 0,
      allCompleted: kampusCompleted,
    });
    return;
  }

  const student = req.currentStudent;
  if (!student) {
    res.status(400).json({ error: 'Akun mahasiswa tidak ditemukan.' });
    return;
  }
  const status = await getStudentSurveyStatus(student.id, student.prodiId, active?.id ?? null);
  res.json(status);
});

surveyRouter.post('/submissions', async (req: AuthenticatedRequest, res) => {
  const role = req.authSession?.user.role;
  const isStaff = role === 'dosen' || role === 'tendik';
  const student = req.currentStudent;

  if (!isStaff && !student) {
    res.status(403).json({ success: false, error: 'Akun responden tidak valid.' });
    return;
  }

  const active = await prisma.period.findFirst({ where: { isActive: true } });
  if (!active) {
    res.status(400).json({ success: false, error: 'Tidak ada periode survey yang aktif saat ini.' });
    return;
  }

  const { formType, lecturerId, answers } = req.body as {
    formType: 'kampus' | 'dosen';
    lecturerId?: string;
    answers: { questionId: string; nilai?: number; teks?: string }[];
  };

  if (!formType || !Array.isArray(answers)) {
    res.status(400).json({ success: false, error: 'Data pengisian survey tidak valid.' });
    return;
  }

  if (formType === 'dosen' && !lecturerId) {
    res.status(400).json({ success: false, error: 'ID dosen wajib disertakan.' });
    return;
  }

  // Cegah pengisian ganda (FR-8)
  const existing = await prisma.submission.findFirst({
    where: isStaff
      ? { userId: req.authSession!.user.id, periodId: active.id, formType }
      : {
          studentId: student!.id,
          periodId: active.id,
          formType,
          lecturerId: formType === 'dosen' ? lecturerId : null,
        },
  });

  if (existing) {
    res.status(409).json({ success: false, error: 'Survey ini sudah pernah Anda kirim sebelumnya.' });
    return;
  }

  // Validasi pertanyaan wajib di server (FR-7)
  const respondentRole = isStaff ? role : 'mahasiswa';
  const requiredQuestions = await prisma.question.findMany({
    where: {
      periodId: active.id,
      formType,
      aktif: true,
      wajib: true,
      targetRoles: { has: respondentRole },
    },
    select: { id: true },
  });
  const answerMap = new Map(answers.map((a) => [a.questionId, a]));
  const missing = requiredQuestions.some((q) => {
    const a = answerMap.get(q.id);
    return !a || (a.nilai === undefined && (!a.teks || a.teks.trim() === ''));
  });

  if (missing) {
    res.status(400).json({ success: false, error: 'Harap lengkapi seluruh pertanyaan wajib.' });
    return;
  }

  await prisma.submission.create({
    data: {
      studentId: isStaff ? null : student!.id,
      userId: isStaff ? req.authSession!.user.id : null,
      periodId: active.id,
      formType,
      lecturerId: formType === 'dosen' ? lecturerId : null,
      answers: {
        create: answers.map((a) => ({
          questionId: a.questionId,
          nilai: a.nilai ?? null,
          teks: a.teks ?? null,
        })),
      },
    },
  });

  res.json({ success: true });
});
