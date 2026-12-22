import { SurveyApi, FormType, Question, Student, Lecturer, Period, SubmissionAnswer, Submission, SurveyStatusSummary } from './types';
import * as XLSX from 'xlsx';

// Inisialisasi Mock Data
const MOCK_PERIODS: Period[] = [
  { id: 'p-1', nama: 'Semester Ganjil 2026/2027', isActive: true },
  { id: 'p-0', nama: 'Semester Genap 2025/2026', isActive: false },
];

const MOCK_PRODI = [
  { id: 'prodi-1', nama: 'Sistem Informasi' },
  { id: 'prodi-2', nama: 'Teknik Informatika' },
  { id: 'prodi-3', nama: 'Ilmu Hukum' },
  { id: 'prodi-4', nama: 'Kesehatan Masyarakat' },
  { id: 'prodi-5', nama: 'Psikologi' },
];

// Helper: Format tanggal lahir untuk password (contoh: 2002-05-14 -> 14052002 atau string tglLahir bersih)
function normalizeTglLahir(val: any): string {
  if (!val) return 'password123';
  if (val instanceof Date) {
    const d = String(val.getDate()).padStart(2, '0');
    const m = String(val.getMonth() + 1).padStart(2, '0');
    const y = val.getFullYear();
    return `${d}${m}${y}`;
  }
  const str = String(val).trim();
  // Jika format YYYY-MM-DD
  const ymdMatch = str.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (ymdMatch) {
    return `${ymdMatch[3].padStart(2, '0')}${ymdMatch[2].padStart(2, '0')}${ymdMatch[1]}`;
  }
  // Jika format DD-MM-YYYY
  const dmyMatch = str.match(/^(\d{1,2})[-/.](\d{1,2})[-/.](\d{4})$/);
  if (dmyMatch) {
    return `${dmyMatch[1].padStart(2, '0')}${dmyMatch[2].padStart(2, '0')}${dmyMatch[3]}`;
  }
  // Hapus tanda baca non-alfanumerik
  const cleaned = str.replace(/[^a-zA-Z0-9]/g, '');
  return cleaned || 'password123';
}

const STORAGE_KEY_STUDENTS = 'uisb_mock_students';
const STORAGE_KEY_LECTURERS = 'uisb_mock_lecturers';

let MOCK_STUDENTS: Student[] = [
  { id: 's-1', nim: '2301001', nama: 'Ahmad Fauzi', tglLahir: '01012003', prodiId: 'prodi-1', prodiNama: 'Sistem Informasi', isActivated: true },
  { id: 's-2', nim: '2301002', nama: 'Siti Nurhaliza', tglLahir: '15042003', prodiId: 'prodi-1', prodiNama: 'Sistem Informasi', isActivated: true },
  { id: 's-3', nim: '2302001', nama: 'Budi Santoso', tglLahir: '20082003', prodiId: 'prodi-2', prodiNama: 'Teknik Informatika', isActivated: true },
];

let MOCK_LECTURERS: Lecturer[] = [
  // MKU (dinilai semua mahasiswa sesuai keputusan terbuka PRD)
  { id: 'l-mku-1', nama: 'Dr. H. Mulyadi, M.Ag (Pendidikan Agama)', isMku: true },
  { id: 'l-mku-2', nama: 'Sri Rahayu, M.Pd (Bahasa Indonesia)', isMku: true },
  // Prodi Sistem Informasi
  { id: 'l-si-1', nama: 'Bambang Sudarsono, M.Kom (Basis Data)', prodiId: 'prodi-1' },
  { id: 'l-si-2', nama: 'Indah Permata, M.Kom (Analisis Proses Bisnis)', prodiId: 'prodi-1' },
  // Prodi Informatika
  { id: 'l-if-1', nama: 'Hendro Wijaya, Ph.D (Kecerdasan Buatan)', prodiId: 'prodi-2' },
];

// Muat dari localStorage jika sudah pernah disimpan
const savedStudents = localStorage.getItem(STORAGE_KEY_STUDENTS);
if (savedStudents) {
  try { MOCK_STUDENTS = JSON.parse(savedStudents); } catch {}
}
const savedLecturers = localStorage.getItem(STORAGE_KEY_LECTURERS);
if (savedLecturers) {
  try { MOCK_LECTURERS = JSON.parse(savedLecturers); } catch {}
}

function persistStudents() {
  localStorage.setItem(STORAGE_KEY_STUDENTS, JSON.stringify(MOCK_STUDENTS));
}
function persistLecturers() {
  localStorage.setItem(STORAGE_KEY_LECTURERS, JSON.stringify(MOCK_LECTURERS));
}

// command: set-text-questions-to-mandatory
let MOCK_QUESTIONS: Question[] = [
  // Survey Kampus
  { id: 'q-k-1', periodId: 'p-1', formType: 'kampus', teks: 'Fasilitas ruang kuliah, AC, dan proyektor berfungsi dengan baik.', tipe: 'skala', wajib: true, urutan: 1, aktif: true },
  { id: 'q-k-2', periodId: 'p-1', formType: 'kampus', teks: 'Ketersediaan dan kebersihan toilet serta area publik kampus memuaskan.', tipe: 'skala', wajib: true, urutan: 2, aktif: true },
  { id: 'q-k-3', periodId: 'p-1', formType: 'kampus', teks: 'Kecepatan dan kestabilan akses Wi-Fi kampus mendukung proses belajar.', tipe: 'skala', wajib: true, urutan: 3, aktif: true },
  { id: 'q-k-4', periodId: 'p-1', formType: 'kampus', teks: 'Pelayanan administrasi dan akademik ramah serta responsif.', tipe: 'skala', wajib: true, urutan: 4, aktif: true },
  { id: 'q-k-5', periodId: 'p-1', formType: 'kampus', teks: 'Saran dan masukan Anda untuk peningkatan fasilitas atau layanan kampus:', tipe: 'teks', wajib: true, urutan: 5, aktif: true },

  // Survey Dosen
  { id: 'q-d-1', periodId: 'p-1', formType: 'dosen', teks: 'Dosen hadir tepat waktu dan memenuhi jumlah pertemuan perkuliahan.', tipe: 'skala', wajib: true, urutan: 1, aktif: true },
  { id: 'q-d-2', periodId: 'p-1', formType: 'dosen', teks: 'Materi kuliah disampaikan dengan jelas dan mudah dipahami.', tipe: 'skala', wajib: true, urutan: 2, aktif: true },
  { id: 'q-d-3', periodId: 'p-1', formType: 'dosen', teks: 'Dosen memberikan kesempatan bertanya dan berdiskusi secara terbuka.', tipe: 'skala', wajib: true, urutan: 3, aktif: true },
  { id: 'q-d-4', periodId: 'p-1', formType: 'dosen', teks: 'Tugas dan ujian yang diberikan relevan dengan materi yang diajarkan.', tipe: 'skala', wajib: true, urutan: 4, aktif: true },
  { id: 'q-d-5', periodId: 'p-1', formType: 'dosen', teks: 'Dosen memberikan umpan balik (feedback) atau evaluasi terhadap tugas.', tipe: 'skala', wajib: true, urutan: 5, aktif: true },
  { id: 'q-d-6', periodId: 'p-1', formType: 'dosen', teks: 'Kesan dan pesan atau saran konstruktif untuk dosen pengampu:', tipe: 'teks', wajib: true, urutan: 6, aktif: true },
];

let MOCK_SUBMISSIONS: Submission[] = [];

// Sesi aktif tersimpan di localStorage
const STORAGE_KEY_AUTH = 'uisb_auth_session';
const STORAGE_KEY_SUBS = 'uisb_mock_submissions';

// Muat submission dari session storage jika ada
const savedSubs = localStorage.getItem(STORAGE_KEY_SUBS);
if (savedSubs) {
  try {
    MOCK_SUBMISSIONS = JSON.parse(savedSubs);
  } catch {
    MOCK_SUBMISSIONS = [];
  }
}

function persistSubmissions() {
  localStorage.setItem(STORAGE_KEY_SUBS, JSON.stringify(MOCK_SUBMISSIONS));
}

export const mockApi: SurveyApi = {
  async login(nim: string, password?: string) {
    if (nim.toLowerCase() === 'admin') {
      const auth = { isAdmin: true };
      localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(auth));
      return auth;
    }
    const student = MOCK_STUDENTS.find(s => s.nim === nim.trim());
    if (!student) {
      return { error: 'NIM tidak terdaftar. Gunakan NIM contoh: 2301001 atau ketik admin untuk akun admin.' };
    }

    // Validasi Password default (tanggal lahir atau password123)
    if (password) {
      const cleanInput = password.trim().replace(/[^a-zA-Z0-9]/g, '');
      const expectedPassword = student.tglLahir ? normalizeTglLahir(student.tglLahir) : 'password123';
      
      // Mengizinkan password default tglLahir atau password master 'password123' untuk kemudahan testing
      if (cleanInput !== expectedPassword && cleanInput !== 'password123') {
        return { error: `Password salah. Gunakan tanggal lahir Anda sebagai password (contoh format: DDMMYYYY).` };
      }
    }

    const auth = { student };
    localStorage.setItem(STORAGE_KEY_AUTH, JSON.stringify(auth));
    return auth;
  },

  async logout() {
    localStorage.removeItem(STORAGE_KEY_AUTH);
  },

  getCurrentUser() {
    const raw = localStorage.getItem(STORAGE_KEY_AUTH);
    if (!raw) return null;
    try {
      return JSON.parse(raw);
    } catch {
      return null;
    }
  },

  async getActivePeriod() {
    return MOCK_PERIODS.find(p => p.isActive) || null;
  },

  async getQuestions(formType: FormType) {
    const activePeriod = await this.getActivePeriod();
    if (!activePeriod) return [];
    return MOCK_QUESTIONS
      .filter(q => q.periodId === activePeriod.id && q.formType === formType && q.aktif)
      .sort((a, b) => a.urutan - b.urutan);
  },

  async getAllQuestions() {
    return [...MOCK_QUESTIONS].sort((a, b) => a.urutan - b.urutan);
  },

  async saveQuestion(q) {
    if (q.id) {
      MOCK_QUESTIONS = MOCK_QUESTIONS.map(item => item.id === q.id ? { ...item, ...q } as Question : item);
    } else {
      const newQ: Question = {
        ...q,
        id: 'q-' + Date.now(),
      } as Question;
      MOCK_QUESTIONS.push(newQ);
    }
  },

  async getLecturersForStudent(studentId: string) {
    const student = MOCK_STUDENTS.find(s => s.id === studentId);
    if (!student) return [];
    const activePeriod = await this.getActivePeriod();
    if (!activePeriod) return [];

    // Mahasiswa menilai: dosen di prodinya + semua dosen MKU (sesuai PRD)
    const availableLecturers = MOCK_LECTURERS.filter(l => l.isMku || l.prodiId === student.prodiId);

    return availableLecturers.map(lecturer => {
      const completed = MOCK_SUBMISSIONS.some(
        s => s.studentId === studentId &&
             s.periodId === activePeriod.id &&
             s.formType === 'dosen' &&
             s.lecturerId === lecturer.id
      );
      return { lecturer, completed };
    });
  },

  async getSurveyStatus(studentId: string): Promise<SurveyStatusSummary> {
    const activePeriod = await this.getActivePeriod();
    if (!activePeriod) {
      return { kampusCompleted: false, totalLecturers: 0, completedLecturers: 0, allCompleted: false };
    }

    const kampusCompleted = MOCK_SUBMISSIONS.some(
      s => s.studentId === studentId && s.periodId === activePeriod.id && s.formType === 'kampus'
    );

    const lecturerStatus = await this.getLecturersForStudent(studentId);
    const totalLecturers = lecturerStatus.length;
    const completedLecturers = lecturerStatus.filter(l => l.completed).length;
    const allCompleted = kampusCompleted && totalLecturers > 0 && completedLecturers === totalLecturers;

    return { kampusCompleted, totalLecturers, completedLecturers, allCompleted };
  },

  async submitSurvey(formType: FormType, answers: SubmissionAnswer[], lecturerId?: string) {
    const user = this.getCurrentUser();
    if (!user?.student) return { success: false, error: 'Sesi berakhir, silakan login kembali.' };
    const activePeriod = await this.getActivePeriod();
    if (!activePeriod) return { success: false, error: 'Tidak ada periode survey yang sedang aktif.' };

    const studentId = user.student.id;
    // Cek pengisian ganda
    const exists = MOCK_SUBMISSIONS.some(
      s => s.studentId === studentId &&
           s.periodId === activePeriod.id &&
           s.formType === formType &&
           (formType === 'kampus' ? true : s.lecturerId === lecturerId)
    );

    if (exists) {
      return { success: false, error: 'Form survey ini sudah pernah dikirimkan sebelumnya.' };
    }

    const newSub: Submission = {
      id: 'sub-' + Date.now(),
      studentId,
      periodId: activePeriod.id,
      formType,
      lecturerId: formType === 'dosen' ? lecturerId : null,
      submittedAt: new Date().toISOString(),
      answers,
    };

    MOCK_SUBMISSIONS.push(newSub);
    persistSubmissions();
    return { success: true };
  },

  async getPeriods() {
    return [...MOCK_PERIODS];
  },

  async setActivePeriod(periodId: string) {
    MOCK_PERIODS.forEach(p => {
      p.isActive = p.id === periodId;
    });
  },

  async createPeriod(nama: string) {
    const newP: Period = { id: 'p-' + Date.now(), nama, isActive: false };
    MOCK_PERIODS.push(newP);
    return newP;
  },

  async getMonitoringData() {
    const list: { student: Student; status: SurveyStatusSummary }[] = [];
    for (const student of MOCK_STUDENTS) {
      const status = await this.getSurveyStatus(student.id);
      list.push({ student, status });
    }
    return list;
  },

  async importStudentsCSV(csvText: string) {
    const lines = csvText.trim().split('\n').slice(1); // skip header
    let imported = 0;
    const errors: string[] = [];

    lines.forEach((line, index) => {
      // Format: nim, nama, tglLahir, prodiNama ATAU nim, nama, prodiNama
      const parts = line.split(',').map(s => s?.trim());
      let nim = '';
      let nama = '';
      let tglLahir: string | undefined = undefined;
      let prodiNama = '';

      if (parts.length >= 4) {
        [nim, nama, tglLahir, prodiNama] = parts;
      } else if (parts.length === 3) {
        [nim, nama, prodiNama] = parts;
      }

      if (!nim || !nama || !prodiNama) {
        errors.push(`Baris ${index + 2}: format tidak lengkap (harus ada nim, nama, tglLahir, prodi)`);
        return;
      }
      let prodi = MOCK_PRODI.find(p => p.nama.toLowerCase() === prodiNama.toLowerCase());
      if (!prodi) {
        prodi = { id: 'prodi-' + Date.now() + Math.random(), nama: prodiNama };
        MOCK_PRODI.push(prodi);
      }
      const existing = MOCK_STUDENTS.find(s => s.nim === nim);
      if (existing) {
        existing.nama = nama;
        existing.prodiId = prodi.id;
        existing.prodiNama = prodi.nama;
        if (tglLahir) existing.tglLahir = normalizeTglLahir(tglLahir);
      } else {
        MOCK_STUDENTS.push({
          id: 's-' + Date.now() + Math.random(),
          nim,
          nama,
          tglLahir: tglLahir ? normalizeTglLahir(tglLahir) : 'password123',
          prodiId: prodi.id,
          prodiNama: prodi.nama,
          isActivated: true, // sesuai jawaban PRD: langsung aktif
        });
      }
      imported++;
    });

    persistStudents();
    return { imported, failed: errors.length, errors };
  },

  async importLecturersCSV(csvText: string) {
    const lines = csvText.trim().split('\n').slice(1);
    let imported = 0;
    const errors: string[] = [];

    lines.forEach((line, index) => {
      const [nama, prodiNama] = line.split(',').map(s => s?.trim());
      if (!nama || !prodiNama) {
        errors.push(`Baris ${index + 2}: format tidak lengkap (nama, prodi)`);
        return;
      }
      const isMku = prodiNama.toLowerCase() === 'mku' || prodiNama.toLowerCase() === 'umum';
      const prodi = isMku ? undefined : MOCK_PRODI.find(p => p.nama.toLowerCase() === prodiNama.toLowerCase());
      
      const existing = MOCK_LECTURERS.find(l => l.nama.toLowerCase() === nama.toLowerCase());
      if (existing) {
        existing.prodiId = prodi?.id;
        existing.isMku = isMku;
      } else {
        MOCK_LECTURERS.push({
          id: 'l-' + Date.now() + Math.random(),
          nama,
          prodiId: prodi?.id,
          isMku,
        });
      }
      imported++;
    });

    persistLecturers();
    return { imported, failed: errors.length, errors };
  },

  async importStudentsExcel(file: File) {
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      if (rows.length <= 1) {
        return { imported: 0, failed: 0, errors: ['File Excel tidak memiliki data.'] };
      }

      // Format header diharapkan: nim, nama, tgl_lahir / tanggal_lahir, prodi
      const dataRows = rows.slice(1);
      let imported = 0;
      const errors: string[] = [];

      dataRows.forEach((row, idx) => {
        if (!row || row.length === 0) return;
        const nim = String(row[0] || '').trim();
        const nama = String(row[1] || '').trim();
        const rawTgl = row[2];
        const prodiNama = String(row[3] || '').trim();

        if (!nim || !nama || !prodiNama) {
          errors.push(`Baris ${idx + 2}: Kolom NIM, Nama, atau Prodi kosong.`);
          return;
        }

        let prodi = MOCK_PRODI.find(p => p.nama.toLowerCase() === prodiNama.toLowerCase());
        if (!prodi) {
          prodi = { id: 'prodi-' + Date.now() + Math.random(), nama: prodiNama };
          MOCK_PRODI.push(prodi);
        }

        const tglFormatted = rawTgl ? normalizeTglLahir(rawTgl) : 'password123';

        const existing = MOCK_STUDENTS.find(s => s.nim === nim);
        if (existing) {
          existing.nama = nama;
          existing.prodiId = prodi.id;
          existing.prodiNama = prodi.nama;
          existing.tglLahir = tglFormatted;
        } else {
          MOCK_STUDENTS.push({
            id: 's-' + Date.now() + Math.random(),
            nim,
            nama,
            tglLahir: tglFormatted,
            prodiId: prodi.id,
            prodiNama: prodi.nama,
            isActivated: true,
          });
        }
        imported++;
      });

      persistStudents();
      return { imported, failed: errors.length, errors };
    } catch (err: any) {
      return { imported: 0, failed: 1, errors: [err.message || 'Gagal membaca file Excel.'] };
    }
  },

  async importLecturersExcel(file: File) {
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const firstSheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[firstSheetName];
      const rows: any[][] = XLSX.utils.sheet_to_json(sheet, { header: 1 });

      if (rows.length <= 1) {
        return { imported: 0, failed: 0, errors: ['File Excel tidak memiliki data.'] };
      }

      // Format: nama, prodi
      const dataRows = rows.slice(1);
      let imported = 0;
      const errors: string[] = [];

      dataRows.forEach((row, idx) => {
        if (!row || row.length === 0) return;
        const nama = String(row[0] || '').trim();
        const prodiNama = String(row[1] || '').trim();

        if (!nama || !prodiNama) {
          errors.push(`Baris ${idx + 2}: Kolom Nama atau Prodi kosong.`);
          return;
        }

        const isMku = prodiNama.toLowerCase() === 'mku' || prodiNama.toLowerCase() === 'umum';
        const prodi = isMku ? undefined : MOCK_PRODI.find(p => p.nama.toLowerCase() === prodiNama.toLowerCase());

        const existing = MOCK_LECTURERS.find(l => l.nama.toLowerCase() === nama.toLowerCase());
        if (existing) {
          existing.prodiId = prodi?.id;
          existing.isMku = isMku;
        } else {
          MOCK_LECTURERS.push({
            id: 'l-' + Date.now() + Math.random(),
            nama,
            prodiId: prodi?.id,
            isMku,
          });
        }
        imported++;
      });

      persistLecturers();
      return { imported, failed: errors.length, errors };
    } catch (err: any) {
      return { imported: 0, failed: 1, errors: [err.message || 'Gagal membaca file Excel.'] };
    }
  },

// command: implement-reset-student-submissions
  async importTendikCSV(csvText: string) {
    const lines = csvText.trim().split('\n').map(l => l.trim()).filter(Boolean);
    let imported = 0;
    for (let i = 0; i < lines.length; i++) {
      if (i === 0 && lines[i].toLowerCase().includes('nip')) continue;
      const parts = lines[i].split(',').map(s => s?.trim());
      if (parts[0] && parts[1]) imported++;
    }
    return { imported, failed: 0, errors: [] };
  },

  async importTendikExcel(_file: File) {
    return { imported: 0, failed: 0, errors: ['Gunakan backend server untuk impor Excel Tendik.'] };
  },

  async exportSubmissionsCSV() {
    const rows = ['id,student_id,period_id,form_type,lecturer_id,submitted_at'];
    MOCK_SUBMISSIONS.forEach(s => {
      rows.push(`${s.id},${s.studentId},${s.periodId},${s.formType},${s.lecturerId || ''},${s.submittedAt}`);
    });
    return rows.join('\n');
  },

  async resetStudentSubmissions(studentId: string) {
    const activePeriod = await this.getActivePeriod();
    if (!activePeriod) return;
    MOCK_SUBMISSIONS = MOCK_SUBMISSIONS.filter(
      s => !(s.studentId === studentId && s.periodId === activePeriod.id)
    );
    persistSubmissions();
  },

  async deleteStudent(studentId: string) {
    MOCK_STUDENTS = MOCK_STUDENTS.filter(s => s.id !== studentId);
    persistStudents();
  },

  async deletePeriod(periodId: string) {
    const idx = MOCK_PERIODS.findIndex(p => p.id === periodId && !p.isActive);
    if (idx !== -1) MOCK_PERIODS.splice(idx, 1);
  },

  async deleteQuestion(questionId: string) {
    MOCK_QUESTIONS = MOCK_QUESTIONS.filter(q => q.id !== questionId);
  },

  async bulkDeleteUsers(target: 'mahasiswa' | 'dosen' | 'tendik') {
    if (target === 'mahasiswa') {
      const count = MOCK_STUDENTS.length;
      MOCK_STUDENTS.length = 0;
      return { deleted: count };
    }
    return { deleted: 0 };
  },
};
