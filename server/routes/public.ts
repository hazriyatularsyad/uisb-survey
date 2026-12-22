// command: express-public-survey-results-route
import { Router } from 'express';
import { prisma } from '../lib/prisma.js';

export const publicRouter = Router();

let cachedPublicResults: { data: unknown; expiresAt: number } | null = null;

publicRouter.get('/results', async (_req, res) => {
  if (cachedPublicResults && cachedPublicResults.expiresAt > Date.now()) {
    res.json(cachedPublicResults.data);
    return;
  }
  const activePeriod = await prisma.period.findFirst({
    where: { isActive: true },
    select: { id: true, nama: true },
  });

  if (!activePeriod) {
    res.json({
      period: null,
      summary: {
        totalSubmissions: 0,
        kampusRespondents: 0,
        dosenEvaluations: 0,
        overallCampusAvg: 0,
        overallLecturerAvg: 0,
      },
      campusByCategory: [],
      lecturerRatings: [],
    });
    return;
  }

  const [kampusQuestions, lecturers, submissions] = await Promise.all([
    prisma.question.findMany({
      where: { periodId: activePeriod.id, formType: 'kampus', aktif: true, tipe: 'skala' },
      select: { id: true, kategori: true, teks: true, urutan: true },
      orderBy: { urutan: 'asc' },
    }),
    prisma.lecturer.findMany({
      include: { prodi: true },
      orderBy: { nama: 'asc' },
    }),
    prisma.submission.findMany({
      where: { periodId: activePeriod.id },
      select: {
        id: true,
        formType: true,
        lecturerId: true,
        user: { select: { role: true } },
        answers: {
          where: { nilai: { not: null } },
          select: { questionId: true, nilai: true },
        },
      },
    }),
  ]);

  // 1. Aggregate Campus Survey per Kategori & per Pertanyaan
  const questionCategoryMap = new Map<string, string>();
  const categoryOrder: string[] = [];
  const questionsByCategory = new Map<string, { id: string; teks: string }[]>();
  const questionStats = new Map<
    string,
    {
      sum: number;
      count: number;
      byRole: Record<'mahasiswa' | 'dosen' | 'tendik', { sum: number; count: number }>;
    }
  >();

  for (const q of kampusQuestions) {
    const kat = q.kategori || 'Lainnya';
    questionCategoryMap.set(q.id, kat);
    if (!categoryOrder.includes(kat)) categoryOrder.push(kat);
    const list = questionsByCategory.get(kat) || [];
    list.push({ id: q.id, teks: q.teks });
    questionsByCategory.set(kat, list);
    questionStats.set(q.id, {
      sum: 0,
      count: 0,
      byRole: {
        mahasiswa: { sum: 0, count: 0 },
        dosen: { sum: 0, count: 0 },
        tendik: { sum: 0, count: 0 },
      },
    });
  }

  const categoryStats = new Map<
    string,
    { sum: number; count: number; dist: Record<number, number> }
  >();
  for (const kat of categoryOrder) {
    categoryStats.set(kat, { sum: 0, count: 0, dist: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 } });
  }

  let kampusRespondents = 0;
  let campusTotalSum = 0;
  let campusTotalCount = 0;

  // 2. Aggregate Lecturer Evaluations per Dosen
  const lecturerStats = new Map<
    string,
    { sum: number; answerCount: number; evalCount: number; dist: Record<number, number> }
  >();
  for (const l of lecturers) {
    lecturerStats.set(l.id, {
      sum: 0,
      answerCount: 0,
      evalCount: 0,
      dist: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 },
    });
  }

  let dosenEvaluations = 0;
  let dosenTotalSum = 0;
  let dosenTotalCount = 0;

  for (const sub of submissions) {
    if (sub.formType === 'kampus') {
      kampusRespondents++;
      const roleKey: 'mahasiswa' | 'dosen' | 'tendik' =
        sub.user?.role === 'dosen' ? 'dosen' : sub.user?.role === 'tendik' ? 'tendik' : 'mahasiswa';
      for (const ans of sub.answers) {
        if (ans.nilai === null) continue;
        const kat = questionCategoryMap.get(ans.questionId);
        if (!kat) continue;
        const st = categoryStats.get(kat);
        if (st) {
          st.sum += ans.nilai;
          st.count++;
          if (st.dist[ans.nilai] !== undefined) st.dist[ans.nilai]++;
        }
        const qSt = questionStats.get(ans.questionId);
        if (qSt) {
          qSt.sum += ans.nilai;
          qSt.count++;
          qSt.byRole[roleKey].sum += ans.nilai;
          qSt.byRole[roleKey].count++;
        }
        campusTotalSum += ans.nilai;
        campusTotalCount++;
      }
    } else if (sub.formType === 'dosen' && sub.lecturerId) {
      dosenEvaluations++;
      const st = lecturerStats.get(sub.lecturerId);
      if (st) {
        st.evalCount++;
        for (const ans of sub.answers) {
          if (ans.nilai === null) continue;
          st.sum += ans.nilai;
          st.answerCount++;
          if (st.dist[ans.nilai] !== undefined) st.dist[ans.nilai]++;
          dosenTotalSum += ans.nilai;
          dosenTotalCount++;
        }
      }
    }
  }

  const campusByCategory = categoryOrder.map((kategori) => {
    const st = categoryStats.get(kategori)!;
    const avg = st.count > 0 ? Number((st.sum / st.count).toFixed(2)) : 0;
    const qList = (questionsByCategory.get(kategori) || []).map((q, i) => {
      const qSt = questionStats.get(q.id)!;
      const calcRoleAvg = (r: 'mahasiswa' | 'dosen' | 'tendik') =>
        qSt.byRole[r].count > 0 ? Number((qSt.byRole[r].sum / qSt.byRole[r].count).toFixed(2)) : 0;
      return {
        code: `Indikator ${i + 1}`,
        teks: q.teks,
        averageScore: qSt.count > 0 ? Number((qSt.sum / qSt.count).toFixed(2)) : 0,
        responseCount: qSt.count,
        byRole: {
          mahasiswa: calcRoleAvg('mahasiswa'),
          dosen: calcRoleAvg('dosen'),
          tendik: calcRoleAvg('tendik'),
        },
      };
    });
    return {
      kategori,
      averageScore: avg,
      responseCount: st.count,
      distribution: st.dist,
      questions: qList,
    };
  });

  const lecturerRatings = lecturers
    .map((l) => {
      const st = lecturerStats.get(l.id)!;
      const avg = st.answerCount > 0 ? Number((st.sum / st.answerCount).toFixed(2)) : 0;
      return {
        lecturerId: l.id,
        nama: l.nama,
        prodiNama: l.isMku ? 'MKU (Umum)' : l.prodi?.nama || '-',
        isMku: l.isMku,
        averageScore: avg,
        evaluationCount: st.evalCount,
        distribution: st.dist,
      };
    })
    .sort((a, b) => b.averageScore - a.averageScore || a.nama.localeCompare(b.nama));

  const payload = {
    period: activePeriod,
    summary: {
      totalSubmissions: submissions.length,
      kampusRespondents,
      dosenEvaluations,
      overallCampusAvg: campusTotalCount > 0 ? Number((campusTotalSum / campusTotalCount).toFixed(2)) : 0,
      overallLecturerAvg: dosenTotalCount > 0 ? Number((dosenTotalSum / dosenTotalCount).toFixed(2)) : 0,
    },
    campusByCategory,
    lecturerRatings,
  };

  cachedPublicResults = { data: payload, expiresAt: Date.now() + 15_000 };
  res.json(payload);
});
