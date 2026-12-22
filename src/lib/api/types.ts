export type FormType = "kampus" | "dosen"
export type RespondentRole = "mahasiswa" | "dosen" | "tendik"

export const RESPONDENT_ROLES: { key: RespondentRole; label: string }[] = [
  { key: "mahasiswa", label: "Mahasiswa" },
  { key: "dosen", label: "Dosen" },
  { key: "tendik", label: "Tendik" },
]

export interface Prodi {
  id: string
  nama: string
}

export interface Period {
  id: string
  nama: string
  isActive: boolean
}

export interface Student {
  id: string
  nim: string
  nama: string
  tglLahir?: string // Format DDMMYYYY atau YYYY-MM-DD
  prodiId: string
  prodiNama?: string
  isActivated: boolean
}

export interface Lecturer {
  id: string
  nama: string
  prodiId?: string // null jika dosen MKU (umum/lintas prodi)
  isMku?: boolean
}

export const KAMPUS_CATEGORIES = [
  'Ruang Perkuliahan',
  'Sarana Pembelajaran',
  'Ruang Kerja & Layanan',
  'Laboratorium & Perpustakaan',
  'Jaringan Internet (Wi-Fi)',
  'Sistem Informasi & LMS',
  'Fasilitas Ibadah',
  'Sanitasi & Kebersihan',
  'Area Parkir & Keamanan',
  'Aksesibilitas & Pemeliharaan',
] as const

export interface Question {
  id: string
  periodId: string
  formType: FormType
  kategori?: string | null
  targetRoles?: RespondentRole[]
  teks: string
  tipe: "skala" | "teks"
  wajib: boolean
  urutan: number
  aktif: boolean
}

export interface SubmissionAnswer {
  questionId: string
  nilai?: number
  teks?: string
}

export interface Submission {
  id: string
  studentId: string
  periodId: string
  formType: FormType
  lecturerId?: string | null
  submittedAt: string
  answers: SubmissionAnswer[]
}

export interface SurveyStatusSummary {
  kampusCompleted: boolean
  totalLecturers: number
  completedLecturers: number
  allCompleted: boolean
}

export interface StaffUser {
  id: string
  name: string
  username?: string | null
  role: 'dosen' | 'tendik'
}

export interface SurveyApi {
  // Auth
  login: (
    nim: string,
    password?: string,
  ) => Promise<{ student?: Student; staffUser?: StaffUser; isAdmin?: boolean; error?: string }>
  logout: () => Promise<void>
  getCurrentUser: () => { student?: Student; staffUser?: StaffUser; isAdmin?: boolean } | null

  // Period & Questions
  getActivePeriod: () => Promise<Period | null>
  getQuestions: (formType: FormType) => Promise<Question[]>
  getAllQuestions: () => Promise<Question[]>
  saveQuestion: (
    question: Omit<Question, "id"> & { id?: string },
  ) => Promise<void>

  // Lecturers & Survey Status
  getLecturersForStudent: (
    studentId: string,
  ) => Promise<{ lecturer: Lecturer; completed: boolean }[]>
  getSurveyStatus: (studentId: string) => Promise<SurveyStatusSummary>

  // Submissions
  submitSurvey: (
    formType: FormType,
    answers: SubmissionAnswer[],
    lecturerId?: string,
  ) => Promise<{ success: boolean; error?: string }>

  // Admin Operations
  getPeriods: () => Promise<Period[]>
  setActivePeriod: (periodId: string) => Promise<void>
  createPeriod: (nama: string) => Promise<Period>
  getMonitoringData: () => Promise<
    { student: Student; status: SurveyStatusSummary }[]
  >
  importStudentsCSV: (
    csvText: string,
  ) => Promise<{ imported: number; failed: number; errors: string[] }>
  importLecturersCSV: (
    csvText: string,
  ) => Promise<{ imported: number; failed: number; errors: string[] }>
  importStudentsExcel: (
    file: File,
  ) => Promise<{ imported: number; failed: number; errors: string[] }>
  importLecturersExcel: (
    file: File,
  ) => Promise<{ imported: number; failed: number; errors: string[] }>
  importTendikCSV: (
    csvText: string,
  ) => Promise<{ imported: number; failed: number; errors: string[] }>
  importTendikExcel: (
    file: File,
  ) => Promise<{ imported: number; failed: number; errors: string[] }>
  exportSubmissionsCSV: () => Promise<string>
  resetStudentSubmissions: (studentId: string) => Promise<void>
  deleteStudent: (studentId: string) => Promise<void>
  deletePeriod: (periodId: string) => Promise<void>
  deleteQuestion: (questionId: string) => Promise<void>
  bulkDeleteUsers: (
    target: 'mahasiswa' | 'dosen' | 'tendik',
  ) => Promise<{ deleted: number }>
}
