import React, { useState, useEffect, useRef } from "react"
import {
  Users,
  Calendar,
  FileText,
  Upload,
  Download,
  LogOut,
  Check,
  Plus,
  Trash2,
  CheckCircle2,
  Clock,
  Search,
  Filter,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  TrendingUp,
  AlertCircle,
  PanelLeftClose,
  PanelLeftOpen,
  FileSpreadsheet,
  X,
  RotateCcw,
  Pencil,
  Menu,
} from "lucide-react"
import { api } from "../lib/api"
import {
  Period,
  Question,
  Student,
  SurveyStatusSummary,
  KAMPUS_CATEGORIES,
  RespondentRole,
  RESPONDENT_ROLES,
} from "../lib/api/types"

interface AdminPageProps {
  onLogout: () => void
}

export const AdminPage: React.FC<AdminPageProps> = ({ onLogout }) => {
  const [activeTab, setActiveTab] = useState<
    "monitoring" | "periode" | "pertanyaan" | "impor"
  >("monitoring")
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false)
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false)
  const [isProdiAccordionOpen, setIsProdiAccordionOpen] = useState(false)
  const [periods, setPeriods] = useState<Period[]>([])
  const [questions, setQuestions] = useState<Question[]>([])
  const [monitoringList, setMonitoringList] = useState<
    {
      role?: "mahasiswa" | "dosen" | "tendik"
      student: Student
      status: SurveyStatusSummary
    }[]
  >([])

  // Filter & Search
  const [searchQuery, setSearchQuery] = useState("")
  const [filterProdi, setFilterProdi] = useState("ALL")
  const [filterRole, setFilterRole] = useState<
    "ALL" | "mahasiswa" | "dosen" | "tendik"
  >("ALL")
  const [filterStatus, setFilterStatus] = useState<
    "ALL" | "unfilled" | "completed"
  >("ALL")

  // Pagination state (10 data per halaman)
  const [currentPage, setCurrentPage] = useState(1)
  const [questionPage, setQuestionPage] = useState(1)
  const [questionFormFilter, setQuestionFormFilter] = useState<
    "ALL" | "kampus" | "dosen"
  >("ALL")
  const [questionKategoriFilter, setQuestionKategoriFilter] =
    useState<string>("ALL")
  const ITEMS_PER_PAGE = 10

  // Impor state
  const [csvStudents, setCsvStudents] = useState("")
  const [csvLecturers, setCsvLecturers] = useState("")
  const [csvTendik, setCsvTendik] = useState("")
  const [bulkDeleteTarget, setBulkDeleteTarget] = useState<
    "mahasiswa" | "dosen" | "tendik"
  >("mahasiswa")
  const [importNotice, setImportNotice] = useState<string | null>(null)
  const [importError, setImportError] = useState<string | null>(null)
  const [toast, setToast] = useState<{
    type: "success" | "error"
    message: string
  } | null>(null)

  const showToast = (type: "success" | "error", message: string) => {
    setToast({ type, message })
    setTimeout(() => {
      setToast((prev) => (prev?.message === message ? null : prev))
    }, 4500)
  }

  const studentFileRef = useRef<HTMLInputElement>(null)
  const lecturerFileRef = useRef<HTMLInputElement>(null)
  const targetDropdownRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        targetDropdownRef.current &&
        !targetDropdownRef.current.contains(e.target as Node)
      ) {
        setIsTargetDropdownOpen(false)
      }
    }
    document.addEventListener("mousedown", handleClickOutside)
    return () => document.removeEventListener("mousedown", handleClickOutside)
  }, [])

  // Form tambah pertanyaan
  const [editingQuestionId, setEditingQuestionId] = useState<string | null>(
    null,
  )
  const [newQText, setNewQText] = useState("")
  const [newQType, setNewQType] = useState<"skala" | "teks">("skala")
  const [newQForm, setNewQForm] = useState<"kampus" | "dosen">("kampus")
  const [newQKategori, setNewQKategori] = useState<string>(KAMPUS_CATEGORIES[0])
  const [newQTargetRoles, setNewQTargetRoles] = useState<RespondentRole[]>([
    "mahasiswa",
    "dosen",
    "tendik",
  ])
  const [isTargetDropdownOpen, setIsTargetDropdownOpen] = useState(false)
  const [newQRequired, setNewQRequired] = useState(true)

  // Form periode baru
  const [newPeriodName, setNewPeriodName] = useState("")

  const refreshAll = async () => {
    const [p, q, m] = await Promise.all([
      api.getPeriods(),
      api.getAllQuestions(),
      api.getMonitoringData(),
    ])
    setPeriods(p)
    setQuestions(q)
    setMonitoringList(m)
  }

  useEffect(() => {
    refreshAll()
  }, [])

  const handleCreatePeriod = async () => {
    if (!newPeriodName) return
    await api.createPeriod(newPeriodName)
    setNewPeriodName("")
    refreshAll()
  }

  const handleActivatePeriod = async (id: string) => {
    await api.setActivePeriod(id)
    refreshAll()
  }

  const handleAddQuestion = async () => {
    if (!newQText.trim()) return
    const activeP = periods.find((p) => p.isActive) || periods[0]
    const existingQ = editingQuestionId
      ? questions.find((q) => q.id === editingQuestionId)
      : null
    await api.saveQuestion({
      id: editingQuestionId || undefined,
      periodId: existingQ?.periodId || activeP.id,
      formType: newQForm,
      kategori: newQForm === "kampus" ? newQKategori : null,
      targetRoles:
        newQTargetRoles.length > 0
          ? newQTargetRoles
          : ["mahasiswa", "dosen", "tendik"],
      teks: newQText.trim(),
      tipe: newQType,
      wajib: newQRequired,
      urutan: existingQ?.urutan || questions.length + 1,
      aktif: true,
    })
    const wasEditing = Boolean(editingQuestionId)
    setEditingQuestionId(null)
    setNewQText("")
    setNewQTargetRoles(["mahasiswa", "dosen", "tendik"])
    setIsTargetDropdownOpen(false)
    await refreshAll()
    showToast(
      "success",
      wasEditing
        ? "Butir pertanyaan berhasil diperbarui."
        : "Butir pertanyaan berhasil ditambahkan.",
    )
  }

  const handleEditQuestion = (q: Question) => {
    setEditingQuestionId(q.id)
    setNewQText(q.teks)
    setNewQForm(q.formType)
    if (q.kategori) setNewQKategori(q.kategori)
    setNewQType(q.tipe)
    setNewQRequired(q.wajib)
    setNewQTargetRoles(
      q.targetRoles && q.targetRoles.length > 0
        ? q.targetRoles
        : ["mahasiswa", "dosen", "tendik"],
    )
    window.scrollTo({ top: 0, behavior: "smooth" })
  }

  const handleCancelEditQuestion = () => {
    setEditingQuestionId(null)
    setNewQText("")
    setNewQTargetRoles(["mahasiswa", "dosen", "tendik"])
    setIsTargetDropdownOpen(false)
  }

  const handleImportStudents = async () => {
    if (!csvStudents) return
    setImportNotice(null)
    setImportError(null)
    try {
      const res = await api.importStudentsCSV(csvStudents)
      if (res.errors.length > 0) {
        setImportError(
          `Peringatan impor mahasiswa: ${res.errors.slice(0, 3).join(", ")}`,
        )
      }
      setImportNotice(
        `Berhasil mengimpor ${res.imported} mahasiswa (${res.failed} gagal).`,
      )
      if (res.imported > 0) {
        await refreshAll()
        showToast("success", `Berhasil mengimpor ${res.imported} mahasiswa.`)
      } else {
        await refreshAll()
        showToast(
          "error",
          `Impor mahasiswa gagal (${res.failed} baris bermasalah).`,
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengimpor data mahasiswa."
      setImportError(msg)
      showToast("error", msg)
    }
  }

  const handleImportLecturers = async () => {
    if (!csvLecturers) return
    setImportNotice(null)
    setImportError(null)
    try {
      const res = await api.importLecturersCSV(csvLecturers)
      if (res.errors.length > 0) {
        setImportError(
          `Peringatan impor dosen: ${res.errors.slice(0, 3).join(", ")}`,
        )
      }
      setImportNotice(
        `Berhasil mengimpor ${res.imported} dosen (${res.failed} gagal).`,
      )
      if (res.imported > 0) {
        await refreshAll()
        showToast("success", `Berhasil mengimpor ${res.imported} dosen.`)
      } else {
        await refreshAll()
        showToast(
          "error",
          `Impor dosen gagal (${res.failed} baris bermasalah).`,
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengimpor data dosen."
      setImportError(msg)
      showToast("error", msg)
    }
  }

  const handleImportTendik = async () => {
    if (!csvTendik) return
    setImportNotice(null)
    setImportError(null)
    try {
      const res = await api.importTendikCSV(csvTendik)
      if (res.errors.length > 0) {
        setImportError(
          `Peringatan impor tendik: ${res.errors.slice(0, 3).join(", ")}`,
        )
      }
      setImportNotice(
        `Berhasil mengimpor ${res.imported} tendik (${res.failed} gagal).`,
      )
      if (res.imported > 0) {
        setCsvTendik("")
        await refreshAll()
        showToast("success", `Berhasil mengimpor ${res.imported} tendik.`)
      } else {
        await refreshAll()
        if (res.failed > 0) {
          showToast(
            "error",
            `Impor tendik selesai dengan ${res.failed} baris gagal.`,
          )
        }
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error ? err.message : "Gagal mengimpor data tendik."
      setImportError(msg)
      showToast("error", msg)
    }
  }

  const handleImportTendikExcel = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportNotice(null)
    setImportError(null)
    try {
      const res = await api.importTendikExcel(file)
      if (res.errors.length > 0) {
        setImportError(
          `Peringatan impor Excel tendik: ${res.errors.slice(0, 3).join(", ")}`,
        )
      }
      setImportNotice(
        `Impor Excel Tendik: ${res.imported} berhasil, ${res.failed} gagal.`,
      )
      if (res.imported > 0) {
        await refreshAll()
        showToast(
          "success",
          `Berhasil mengimpor ${res.imported} tendik dari Excel.`,
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengimpor file Excel tendik."
      setImportError(msg)
      showToast("error", msg)
    } finally {
      e.target.value = ""
    }
  }

  const handleUploadExcelStudents = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportNotice(null)
    setImportError(null)
    try {
      const res = await api.importStudentsExcel(file)
      if (res.errors.length > 0) {
        setImportError(
          `Catatan Excel mahasiswa: ${res.errors.slice(0, 3).join(", ")}`,
        )
      }
      setImportNotice(
        `Sukses mengimpor file Excel: ${res.imported} mahasiswa ditambahkan/diperbarui (${res.failed} gagal). Password default setiap mahasiswa telah disetel sesuai tanggal lahir.`,
      )
      if (res.imported > 0) {
        await refreshAll()
        showToast(
          "success",
          `Berhasil mengimpor ${res.imported} mahasiswa dari Excel.`,
        )
      } else {
        await refreshAll()
        showToast(
          "error",
          `Gagal mengimpor Excel mahasiswa (${res.failed} gagal).`,
        )
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengunggah file Excel mahasiswa."
      setImportError(msg)
      showToast("error", msg)
    } finally {
      if (studentFileRef.current) studentFileRef.current.value = ""
    }
  }

  const handleUploadExcelLecturers = async (
    e: React.ChangeEvent<HTMLInputElement>,
  ) => {
    const file = e.target.files?.[0]
    if (!file) return
    setImportNotice(null)
    setImportError(null)
    try {
      const res = await api.importLecturersExcel(file)
      if (res.errors.length > 0) {
        setImportError(
          `Catatan Excel dosen: ${res.errors.slice(0, 3).join(", ")}`,
        )
      }
      setImportNotice(
        `Sukses mengimpor file Excel: ${res.imported} dosen ditambahkan/diperbarui (${res.failed} gagal).`,
      )
      if (res.imported > 0) {
        await refreshAll()
        showToast(
          "success",
          `Berhasil mengimpor ${res.imported} dosen dari Excel.`,
        )
      } else {
        await refreshAll()
        showToast("error", `Gagal mengimpor Excel dosen (${res.failed} gagal).`)
      }
    } catch (err: unknown) {
      const msg =
        err instanceof Error
          ? err.message
          : "Gagal mengunggah file Excel dosen."
      setImportError(msg)
      showToast("error", msg)
    } finally {
      if (lecturerFileRef.current) lecturerFileRef.current.value = ""
    }
  }

  {
    /* // command: add-action-delete-student-submission */
  }
  const handleResetStudent = async (studentId: string, studentName: string) => {
    const ok = window.confirm(
      `Apakah Anda yakin ingin mereset seluruh data pengisian survey atas nama ${studentName}? Status mahasiswa akan kembali menjadi belum mengisi.`,
    )
    if (!ok) return
    await api.resetStudentSubmissions(studentId)
    await refreshAll()
    showToast("success", `Jawaban survey ${studentName} berhasil direset.`)
  }

  const handleDeleteStudent = async (
    studentId: string,
    studentName: string,
  ) => {
    const ok = window.confirm(
      `Hapus permanen data mahasiswa "${studentName}" beserta akun login-nya?`,
    )
    if (!ok) return
    try {
      await api.deleteStudent(studentId)
      await refreshAll()
      showToast("success", `Mahasiswa "${studentName}" berhasil dihapus.`)
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Gagal menghapus mahasiswa.",
      )
    }
  }

  const handleDeletePeriod = async (periodId: string, periodName: string) => {
    const ok = window.confirm(
      `Hapus periode "${periodName}" beserta seluruh pertanyaan dan jawabannya?`,
    )
    if (!ok) return
    try {
      await api.deletePeriod(periodId)
      await refreshAll()
      showToast("success", `Periode "${periodName}" berhasil dihapus.`)
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Gagal menghapus periode.",
      )
    }
  }

  const handleDeleteQuestion = async (questionId: string) => {
    const ok = window.confirm("Hapus butir pertanyaan ini?")
    if (!ok) return
    try {
      await api.deleteQuestion(questionId)
      await refreshAll()
      showToast("success", "Butir pertanyaan berhasil dihapus.")
    } catch (err: unknown) {
      showToast(
        "error",
        err instanceof Error ? err.message : "Gagal menghapus pertanyaan.",
      )
    }
  }

  const handleExportCSV = async () => {
    const csv = await api.exportSubmissionsCSV()
    const blob = new Blob([csv], { type: "text/csv" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = `survey-submissions-${Date.now()}.csv`
    a.click()
  }

  // Stat calculations
  const totalStudents = monitoringList.length
  const completedStudents = monitoringList.filter(
    (m) => m.status.allCompleted,
  ).length
  const inProgressStudents = monitoringList.filter(
    (m) =>
      !m.status.allCompleted &&
      (m.status.kampusCompleted || m.status.completedLecturers > 0),
  ).length
  const activePeriod = periods.find((p) => p.isActive)

  // Filtered monitoring
  const filteredMonitoring = monitoringList.filter((m) => {
    const matchSearch =
      m.student.nama.toLowerCase().includes(searchQuery.toLowerCase()) ||
      m.student.nim.includes(searchQuery)
    const matchProdi =
      filterProdi === "ALL" || m.student.prodiNama === filterProdi
    const itemRole = m.role || "mahasiswa"
    const matchRole = filterRole === "ALL" || itemRole === filterRole
    const matchStatus =
      filterStatus === "ALL" ||
      (filterStatus === "unfilled" && !m.status.allCompleted) ||
      (filterStatus === "completed" && m.status.allCompleted)
    return matchSearch && matchProdi && matchRole && matchStatus
  })

  // Pagination calculation
  const totalPages = Math.ceil(filteredMonitoring.length / ITEMS_PER_PAGE) || 1
  const validCurrentPage = Math.min(Math.max(currentPage, 1), totalPages)
  const startIndex = (validCurrentPage - 1) * ITEMS_PER_PAGE
  const paginatedMonitoring = filteredMonitoring.slice(
    startIndex,
    startIndex + ITEMS_PER_PAGE,
  )

  const uniqueProdis = Array.from(
    new Set(
      monitoringList
        .map((m) => m.student.prodiNama)
        .filter((p): p is string => Boolean(p)),
    ),
  )

  const unfilledByProdi = uniqueProdis
    .map((prodi) => {
      const studentsInProdi = monitoringList.filter(
        (m) => m.student.prodiNama === prodi,
      )
      const total = studentsInProdi.length
      const belum = studentsInProdi.filter((m) => !m.status.allCompleted).length
      const persenBelum = total > 0 ? Math.round((belum / total) * 100) : 0
      return { prodi, total, belum, persenBelum }
    })
    .sort((a, b) => b.belum - a.belum)

  // Helper untuk generate halaman pagination dengan ellipsis (...)
  const getPaginationPages = (
    current: number,
    total: number,
  ): (number | string)[] => {
    if (total <= 5) {
      return Array.from({ length: total }, (_, i) => i + 1)
    }
    const pages: (number | string)[] = []
    if (current <= 3) {
      pages.push(1, 2, 3, 4, "...", total)
    } else if (current >= total - 2) {
      pages.push(1, "...", total - 3, total - 2, total - 1, total)
    } else {
      pages.push(1, "...", current - 1, current, current + 1, "...", total)
    }
    return pages
  }

  const navItems = [
    {
      key: "monitoring",
      label: "Monitoring",
      icon: Users,
      badge: totalStudents,
    },
    { key: "periode", label: "Kelola Periode", icon: Calendar },
    {
      key: "pertanyaan",
      label: "Butir Pertanyaan",
      icon: FileText,
      badge: questions.length,
    },
    { key: "impor", label: "Impor & Ekspor Data", icon: Upload },
  ]

  return (
    <div className="min-h-screen w-full flex flex-col md:flex-row relative overflow-x-hidden p-3 sm:p-4 lg:p-6 gap-4 lg:gap-6">
      {/* Background Architectural Blur Silhouette */}
      <div
        className="fixed inset-0 pointer-events-none -z-20 opacity-35 bg-cover bg-center mix-blend-overlay filter blur-sm"
        style={{
          backgroundImage: `radial-gradient(circle at 75% 25%, rgba(124, 58, 237, 0.28), transparent 50%), radial-gradient(circle at 10% 70%, rgba(192, 132, 252, 0.35), transparent 60%)`,
        }}
      />

      {/* Decorative Floating Glowing Glass Spheres */}
      <div className="fixed -top-16 -left-16 w-80 h-80 rounded-full bg-gradient-to-br from-white/70 to-purple-300/30 blur-2xl pointer-events-none -z-10 shadow-2xl" />
      <div className="fixed bottom-0 -right-16 w-96 h-96 rounded-full bg-gradient-to-tl from-purple-400/30 to-white/40 blur-3xl pointer-events-none -z-10" />

      {/* ========================================================
          MOBILE TOP BAR WITH TOP-RIGHT HAMBURGER POPOVER MENU
         ======================================================== */}
      <div className="md:hidden relative z-40 flex items-center justify-between glass-panel-ref rounded-2xl px-4 py-3 border border-white/60 shadow-lg">
        <div className="flex items-center gap-2.5">
          <img
            src="/logo-uisb.png"
            alt="Logo UISB"
            className="h-8 w-auto object-contain"
          />
          <span className="text-xs font-black text-[#1E1B4B]">Admin UISB</span>
        </div>

        <button
          type="button"
          onClick={() => setIsMobileMenuOpen((prev) => !prev)}
          aria-label="Toggle Menu Admin"
          aria-expanded={isMobileMenuOpen}
          className="p-2 rounded-xl bg-white/75 hover:bg-white text-[#5B21B6] border border-white/80 shadow-xs transition-colors cursor-pointer"
        >
          {isMobileMenuOpen ? (
            <X className="w-5 h-5" />
          ) : (
            <Menu className="w-5 h-5" />
          )}
        </button>

        {isMobileMenuOpen && (
          <>
            <div
              className="fixed inset-0 z-40"
              onClick={() => setIsMobileMenuOpen(false)}
            />
            <div className="absolute right-0 top-full mt-2 w-64 z-50 glass-panel-ref rounded-2xl p-3 border border-white/80 shadow-2xl space-y-1.5 animate-in fade-in slide-in-from-top-2 duration-150">
              {navItems.map((tab) => {
                const isActive = activeTab === tab.key
                const Icon = tab.icon
                return (
                  <button
                    key={tab.key}
                    type="button"
                    onClick={() => {
                      setActiveTab(tab.key as any)
                      setIsMobileMenuOpen(false)
                    }}
                    className={`w-full flex items-center justify-between px-3.5 py-2.5 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                      isActive
                        ? "bg-[#7C3AED] text-white shadow-sm"
                        : "text-[#524479] hover:bg-white/80 hover:text-[#1E1B4B]"
                    }`}
                  >
                    <span className="flex items-center gap-2.5">
                      <Icon className="w-4 h-4 shrink-0" />
                      <span>{tab.label}</span>
                    </span>
                    {tab.badge !== undefined && (
                      <span
                        className={`text-[10px] font-black px-2 py-0.5 rounded-full ${
                          isActive
                            ? "bg-white/20 text-white"
                            : "bg-purple-100 text-[#5B21B6]"
                        }`}
                      >
                        {tab.badge}
                      </span>
                    )}
                  </button>
                )
              })}
              <div className="pt-1.5 mt-1.5 border-t border-white/60">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false)
                    onLogout()
                  }}
                  className="w-full flex items-center gap-2.5 px-3.5 py-2.5 rounded-xl text-xs font-bold text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4 shrink-0" />
                  <span>Keluar</span>
                </button>
              </div>
            </div>
          </>
        )}
      </div>

      {/* ========================================================
          FULL-HEIGHT COLLAPSIBLE FLOATING GLASSMORPHIC SIDEBAR
         ======================================================== */}
      <aside
        className={`hidden md:flex shrink-0 z-30 transition-all duration-300 ease-in-out md:sticky md:top-6 md:h-[calc(100vh-3rem)] flex-col justify-between p-4 sm:p-5 glass-panel-ref rounded-3xl border border-white/60 shadow-2xl shadow-purple-900/10 backdrop-blur-2xl ${
          isSidebarCollapsed ? "w-full md:w-20" : "w-full md:w-72"
        }`}
      >
        {/* Top: Brand & Toggle */}
        <div>
          <div
            className={`pb-4 border-b border-white/50 mb-4 transition-all duration-300 ${
              isSidebarCollapsed
                ? "flex flex-col items-center gap-3"
                : "flex items-center justify-between gap-2"
            }`}
          >
            {/* Expanded Logo */}
            {!isSidebarCollapsed && (
              <div className="overflow-hidden transition-all duration-300 flex-1">
                <div className="w-full rounded-2xl bg-gradient-to-br from-white/75 to-white/45 backdrop-blur-2xl py-2 px-1 shadow-md shadow-purple-900/10 border border-white/90 outline outline-1 outline-white/60 -outline-offset-1 flex items-center justify-center">
                  <img
                    src="/logo-uisb.png"
                    alt="Logo Universitas Islam Sumatera Barat"
                    className="w-full h-auto max-h-16 object-contain drop-shadow-[0_2px_4px_rgba(124,58,237,0.12)]"
                  />
                </div>
              </div>
            )}

            {/* Collapsed Logo (Centered above toggle) */}
            {isSidebarCollapsed && (
              <div className="w-11 h-11 rounded-2xl flex items-center justify-center bg-gradient-to-br from-white/75 to-white/45 backdrop-blur-2xl p-1.5 shadow-md shadow-purple-900/10 border border-white/90 outline outline-1 outline-white/60 -outline-offset-1 shrink-0">
                <img
                  src="/logo-uisb.png"
                  alt="Logo UISB"
                  className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(124,58,237,0.12)]"
                />
              </div>
            )}

            {/* Collapse / Expand Toggle Button */}
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              className={`p-2 rounded-xl text-[#524479] hover:text-[#7C3AED] hover:bg-white/70 transition-all cursor-pointer shadow-2xs border border-white/50 shrink-0 ${
                isSidebarCollapsed
                  ? "w-10 h-10 flex items-center justify-center bg-white/40"
                  : ""
              }`}
              title={
                isSidebarCollapsed ? "Perluas Sidebar" : "Perkecil Sidebar"
              }
              aria-label="Toggle Sidebar"
            >
              {isSidebarCollapsed ? (
                <PanelLeftOpen className="w-5 h-5" />
              ) : (
                <PanelLeftClose className="w-5 h-5" />
              )}
            </button>
          </div>

          {/* Section Label */}
          {!isSidebarCollapsed && (
            <div className="mb-2 px-2 hidden md:block">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#7C6FA6]">
                Menu Navigasi
              </span>
            </div>
          )}

          {/* Navigation Links */}
          <nav className="flex flex-row md:flex-col gap-2 overflow-x-auto md:overflow-visible pb-1 md:pb-0">
            {navItems.map((tab) => {
              const Icon = tab.icon
              const isActive = activeTab === tab.key
              return (
                <button
                  key={tab.key}
                  onClick={() => {
                    setActiveTab(tab.key as any)
                    setCurrentPage(1)
                  }}
                  title={isSidebarCollapsed ? tab.label : undefined}
                  className={`w-full text-xs font-black flex items-center rounded-2xl transition-all cursor-pointer ${
                    isSidebarCollapsed
                      ? "md:justify-center md:px-0 md:py-3.5 px-3 py-2.5"
                      : "justify-between px-3.5 py-3"
                  } ${
                    isActive
                      ? "nav-pill-active shadow-lg shadow-purple-600/35 ring-1 ring-white/60"
                      : "nav-pill-inactive hover:bg-white/70"
                  }`}
                >
                  <div
                    className={`flex items-center gap-3 ${isSidebarCollapsed ? "md:justify-center" : ""}`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span
                      className={`whitespace-nowrap transition-all duration-200 ${isSidebarCollapsed ? "md:hidden" : "block"}`}
                    >
                      {tab.label}
                    </span>
                  </div>
                  {tab.badge !== undefined && (
                    <span
                      className={`text-[10px] px-2 py-0.5 rounded-full font-black ${
                        isSidebarCollapsed ? "md:hidden" : "block"
                      } ${
                        isActive
                          ? "bg-[#5B21B6] text-white"
                          : "bg-purple-200/70 text-[#5B21B6]"
                      }`}
                    >
                      {tab.badge}
                    </span>
                  )}
                </button>
              )
            })}
          </nav>
        </div>

        {/* Bottom Section: Active Period Mini Pill & Logout */}
        <div className="pt-4 mt-4 border-t border-white/50 space-y-2">
          {!isSidebarCollapsed && (
            <div className="hidden md:block p-3 rounded-2xl bg-white/40 border border-white/60 mb-2">
              <div className="text-[10px] font-black uppercase tracking-wider text-[#524479] flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" />
                Periode Aktif
              </div>
              <p className="text-xs font-bold text-[#1E1B4B] truncate mt-1">
                {activePeriod?.nama || "Tidak Aktif"}
              </p>
            </div>
          )}

          <button
            onClick={onLogout}
            className={`w-full py-2.5 rounded-2xl text-xs font-bold flex items-center transition-all cursor-pointer text-rose-600 hover:bg-rose-50/70 border border-rose-200/50 ${
              isSidebarCollapsed
                ? "md:justify-center px-0"
                : "justify-center gap-2 px-3"
            }`}
            title="Keluar dari sesi administrator"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            <span className={isSidebarCollapsed ? "md:hidden" : "block"}>
              Keluar
            </span>
          </button>
        </div>
      </aside>

      {/* ========================================================
          MAIN WORKSPACE CONTENT (Full Width & Responsive)
         ======================================================== */}
      <div className="flex-1 min-w-0 pb-16">
        <div className="w-full max-w-[1600px] mx-auto space-y-6">
          {/* ========================================================
              STATISTICS CARDS
             ======================================================== */}
          <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
            {/* Card 1: Total Mahasiswa (Hover -> Belum Mengisi) */}
            <div className="group glass-card-ref rounded-2xl sm:rounded-3xl px-3.5 py-2.5 sm:p-5 flex flex-row items-center justify-between sm:flex-col sm:items-stretch sm:justify-between h-16 sm:h-40 relative overflow-hidden cursor-default transition-colors">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 sm:gap-2">
                  <div className="hidden sm:block p-1.5 rounded-lg bg-purple-100/90 text-[#7C3AED] group-hover:bg-amber-100/90 group-hover:text-amber-700 transition-colors">
                    <Users className="w-4 h-4" />
                  </div>
                  <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#433878] group-hover:hidden leading-tight">
                    TOTAL MAHASISWA
                  </span>
                  <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-amber-800 hidden group-hover:inline leading-tight">
                    BELUM MENGISI
                  </span>
                </div>
                <span className="hidden sm:inline text-[10px] font-bold text-[#7C6FA6] opacity-70 group-hover:opacity-0 transition-opacity">
                  Hover detail
                </span>
              </div>
              <div className="relative shrink-0">
                <div className="group-hover:opacity-0 transition-opacity duration-150">
                  <p className="text-xl sm:text-3xl font-black text-[#1E1B4B] tabular-nums">
                    {totalStudents}
                  </p>
                  <p className="hidden sm:flex text-[11px] text-emerald-600 font-bold mt-1 items-center gap-0.5">
                    <TrendingUp className="w-3 h-3" /> ↑ 0% dari periode lalu
                  </p>
                </div>
                <div className="absolute inset-0 opacity-0 group-hover:opacity-100 transition-opacity duration-150 flex items-center justify-end sm:block">
                  <p className="text-xl sm:text-3xl font-black text-amber-600 tabular-nums">
                    {totalStudents - completedStudents}
                  </p>
                  <p className="hidden sm:block text-[11px] text-amber-800 font-bold mt-1">
                    Belum selesai dari {totalStudents} mahasiswa
                  </p>
                </div>
              </div>
              <svg
                className="hidden sm:block absolute bottom-1 right-2 w-28 h-12 text-purple-400/50 pointer-events-none"
                viewBox="0 0 100 40"
                fill="none"
              >
                <path
                  d="M0 35 Q 25 38 45 28 T 85 15 T 100 8"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Card 2: Tuntas Mengisi */}
            <div className="glass-card-ref rounded-2xl sm:rounded-3xl px-3.5 py-2.5 sm:p-5 flex flex-row items-center justify-between sm:flex-col sm:items-stretch sm:justify-between h-16 sm:h-40 relative overflow-hidden">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="hidden sm:block p-1.5 rounded-lg bg-emerald-100/90 text-[#10B981]">
                  <CheckCircle2 className="w-4 h-4" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#065F46] leading-tight">
                  TUNTAS MENGISI
                </span>
              </div>
              <div className="shrink-0">
                <p className="text-xl sm:text-3xl font-black text-[#1E1B4B] tabular-nums">
                  {completedStudents}
                </p>
                <p className="hidden sm:flex text-[11px] text-emerald-600 font-bold mt-1 items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> ↑ 0% dari periode lalu
                </p>
              </div>
              <svg
                className="hidden sm:block absolute bottom-1 right-2 w-28 h-12 text-emerald-400/50 pointer-events-none"
                viewBox="0 0 100 40"
                fill="none"
              >
                <path
                  d="M0 30 Q 30 35 50 22 T 80 18 T 100 5"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Card 3: Dalam Proses */}
            <div className="glass-card-ref rounded-2xl sm:rounded-3xl px-3.5 py-2.5 sm:p-5 flex flex-row items-center justify-between sm:flex-col sm:items-stretch sm:justify-between h-16 sm:h-40 relative overflow-hidden">
              <div className="flex items-center gap-1.5 sm:gap-2">
                <div className="hidden sm:block p-1.5 rounded-lg bg-amber-100/90 text-[#F59E0B]">
                  <Clock className="w-4 h-4" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#92400E] leading-tight">
                  DALAM PROSES
                </span>
              </div>
              <div className="shrink-0">
                <p className="text-xl sm:text-3xl font-black text-[#1E1B4B] tabular-nums">
                  {inProgressStudents}
                </p>
                <p className="hidden sm:flex text-[11px] text-amber-600 font-bold mt-1 items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> ↑ 0% dari periode lalu
                </p>
              </div>
              <svg
                className="hidden sm:block absolute bottom-1 right-2 w-28 h-12 text-amber-400/50 pointer-events-none"
                viewBox="0 0 100 40"
                fill="none"
              >
                <path
                  d="M0 36 Q 25 38 55 30 T 80 18 T 100 12"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>

            {/* Card 4: Periode Aktif */}
            <div className="glass-card-ref rounded-2xl sm:rounded-3xl px-3.5 py-2.5 sm:p-5 flex flex-row items-center justify-between sm:flex-col sm:items-stretch sm:justify-between h-16 sm:h-40 relative overflow-hidden gap-2">
              <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
                <div className="hidden sm:block p-1.5 rounded-lg bg-blue-100/90 text-[#3B82F6]">
                  <Calendar className="w-4 h-4" />
                </div>
                <span className="text-[10px] sm:text-[11px] font-black uppercase tracking-wider text-[#1E40AF] leading-tight">
                  PERIODE AKTIF
                </span>
              </div>
              <div className="min-w-0 text-right sm:text-left">
                <p
                  className="text-xs sm:text-sm font-black text-[#1E1B4B] leading-snug line-clamp-1 sm:line-clamp-2"
                  title={activePeriod?.nama || "Belum Ada"}
                >
                  {activePeriod?.nama || "Tidak Aktif"}
                </p>
                <p className="hidden sm:flex text-[11px] text-[#524479] font-semibold mt-1 items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 inline-block animate-pulse" />
                  <span>Semester aktif kuesioner</span>
                </p>
              </div>
              <svg
                className="hidden sm:block absolute bottom-1 right-2 w-28 h-12 text-blue-400/50 pointer-events-none"
                viewBox="0 0 100 40"
                fill="none"
              >
                <path
                  d="M0 35 Q 30 38 50 30 T 85 20 T 100 15"
                  stroke="currentColor"
                  strokeWidth="2.5"
                  strokeLinecap="round"
                />
              </svg>
            </div>
          </section>

          {/* ========================================================
              ACTIVE TAB VIEW CONTENT
             ======================================================== */}
          <main className="w-full min-w-0">
            {/* TAB 1: MONITORING MAHASISWA */}
            {activeTab === "monitoring" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                {/* Card Belum Mengisi per Prodi */}
                {unfilledByProdi.length > 0 && (
                  <div className="glass-card-ref p-4 sm:p-6 space-y-3 sm:space-y-4">
                    <div className="flex items-center justify-between gap-3 sm:pb-3 sm:border-b sm:border-white/60">
                      <button
                        type="button"
                        onClick={() =>
                          setIsProdiAccordionOpen((prev) => !prev)
                        }
                        aria-expanded={isProdiAccordionOpen}
                        className="flex items-center justify-between gap-3 flex-1 text-left sm:cursor-default cursor-pointer"
                      >
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 sm:w-9 sm:h-9 rounded-xl sm:rounded-2xl bg-gradient-to-br from-amber-400/25 to-purple-500/20 border border-white/80 flex items-center justify-center text-[#7C3AED] shrink-0">
                            <AlertCircle className="w-4 h-4" />
                          </div>
                          <div>
                            <div className="flex flex-wrap items-center gap-2">
                              <h3 className="text-xs sm:text-sm font-black text-[#1E1B4B] tracking-tight">
                                Belum Mengisi per Program Studi
                              </h3>
                              <span className="px-2 py-0.5 rounded-full text-[10px] font-black bg-amber-100/90 text-amber-800 border border-amber-200/70 tabular-nums">
                                {totalStudents - completedStudents} total belum
                              </span>
                            </div>
                            <p className="hidden sm:block text-[11px] text-[#7C6FA6] font-medium mt-0.5">
                              Pilih kartu prodi untuk memfilter daftar mahasiswa
                              di bawah.
                            </p>
                          </div>
                        </div>
                        <ChevronDown
                          className={`w-4 h-4 text-[#7C3AED] shrink-0 sm:hidden transition-transform duration-200 ${
                            isProdiAccordionOpen ? "rotate-180" : ""
                          }`}
                        />
                      </button>
                      {filterProdi !== "ALL" && (
                        <button
                          type="button"
                          onClick={() => {
                            setFilterProdi("ALL")
                            setCurrentPage(1)
                          }}
                          className="hidden sm:inline-flex px-3.5 py-1.5 rounded-full text-[11px] font-black bg-[#7C3AED] text-white hover:bg-[#6D28D9] transition-colors cursor-pointer shadow-xs shrink-0"
                        >
                          Tampilkan Semua Prodi
                        </button>
                      )}
                    </div>

                    <div
                      className={`${
                        isProdiAccordionOpen ? "grid" : "hidden sm:grid"
                      } grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-3 pt-2 sm:pt-0 border-t border-white/60 sm:border-t-0`}
                    >
                      {unfilledByProdi.map((item) => {
                        const isSelected = filterProdi === item.prodi
                        const selesai = item.total - item.belum
                        const isDone = item.belum === 0
                        const isHighUnfilled = item.persenBelum >= 50
                        return (
                          <button
                            key={item.prodi}
                            type="button"
                            onClick={() => {
                              setFilterProdi(isSelected ? "ALL" : item.prodi)
                              setCurrentPage(1)
                            }}
                            className={`group relative overflow-hidden text-left p-4 rounded-2xl border transition-colors cursor-pointer ${
                              isSelected
                                ? "bg-purple-50/95 border-[#7C3AED]/50 ring-2 ring-[#7C3AED]/35 shadow-sm"
                                : "bg-white/65 border-white/85 hover:bg-white/90 hover:border-purple-200/80"
                            }`}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <span
                                className="text-xs font-black text-[#1E1B4B] line-clamp-1 group-hover:text-[#5B21B6] transition-colors"
                                title={item.prodi}
                              >
                                {item.prodi}
                              </span>
                              <span
                                className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-black tabular-nums ${
                                  isDone
                                    ? "bg-emerald-100 text-emerald-700"
                                    : isHighUnfilled
                                      ? "bg-rose-100 text-rose-700"
                                      : "bg-amber-100 text-amber-800"
                                }`}
                              >
                                {isDone
                                  ? "Lengkap"
                                  : `${item.persenBelum}% belum`}
                              </span>
                            </div>

                            <div className="mt-3 flex items-baseline justify-between gap-2">
                              <div className="flex items-baseline gap-1.5">
                                <span className="text-2xl font-black text-[#1E1B4B] tabular-nums tracking-tight">
                                  {item.belum}
                                </span>
                                <span className="text-[11px] font-bold text-[#7C6FA6]">
                                  belum
                                </span>
                              </div>
                              <span className="text-[10px] font-bold text-[#7C6FA6] tabular-nums">
                                {selesai}/{item.total} selesai
                              </span>
                            </div>

                            <div className="mt-3 h-1.5 w-full rounded-full bg-purple-100/90 overflow-hidden">
                              <div
                                className={`h-full rounded-full ${
                                  isDone
                                    ? "bg-emerald-500"
                                    : isHighUnfilled
                                      ? "bg-gradient-to-r from-amber-500 to-rose-500"
                                      : "bg-gradient-to-r from-amber-400 to-amber-500"
                                }`}
                                style={{ width: `${item.persenBelum}%` }}
                              />
                            </div>
                          </button>
                        )
                      })}
                    </div>
                  </div>
                )}

                {/* Search & Filter Toolbar */}
                <div className="flex flex-col sm:flex-row gap-3 items-stretch sm:items-center justify-between">
                  <div className="flex flex-wrap items-center gap-3 w-full">
                    <div className="pill-input px-4 py-2.5 flex items-center gap-2.5 w-full sm:flex-1 sm:min-w-[220px]">
                      <Search className="w-4 h-4 text-[#7C6FA6]" />
                      <input
                        type="text"
                        placeholder="Cari nama atau NIM..."
                        value={searchQuery}
                        onChange={(e) => {
                          setSearchQuery(e.target.value)
                          setCurrentPage(1)
                        }}
                        className="w-full text-xs bg-transparent focus:outline-none text-[#1E1B4B] placeholder:text-[#7C6FA6] font-medium"
                      />
                    </div>

                    <div className="pill-input px-4 py-2.5 flex items-center gap-2 cursor-pointer">
                      <Filter className="w-3.5 h-3.5 text-[#7C6FA6]" />
                      <select
                        value={filterProdi}
                        onChange={(e) => {
                          setFilterProdi(e.target.value)
                          setCurrentPage(1)
                        }}
                        className="text-xs bg-transparent focus:outline-none text-[#1E1B4B] font-bold cursor-pointer pr-1"
                      >
                        <option value="ALL">Semua Program Studi / Unit</option>
                      </select>
                    </div>

                    <div className="pill-input px-4 py-2.5 flex items-center gap-2 cursor-pointer">
                      <Users className="w-3.5 h-3.5 text-[#7C6FA6]" />
                      <select
                        value={filterRole}
                        onChange={(e) => {
                          setFilterRole(
                            e.target.value as
                              | "ALL"
                              | "mahasiswa"
                              | "dosen"
                              | "tendik",
                          )
                          setCurrentPage(1)
                        }}
                        className="text-xs bg-transparent focus:outline-none text-[#1E1B4B] font-bold cursor-pointer pr-1"
                      >
                        <option value="ALL">Semua Peran</option>
                        <option value="mahasiswa">Mahasiswa</option>
                        <option value="dosen">Dosen</option>
                        <option value="tendik">Tendik</option>
                      </select>
                    </div>

                    <div className="pill-input px-4 py-2.5 flex items-center gap-2 cursor-pointer">
                      <select
                        value={filterStatus}
                        onChange={(e) => {
                          setFilterStatus(
                            e.target.value as "ALL" | "unfilled" | "completed",
                          )
                          setCurrentPage(1)
                        }}
                        className="text-xs bg-transparent focus:outline-none text-[#1E1B4B] font-bold cursor-pointer pr-1"
                      >
                        <option value="ALL">Semua Status</option>
                        <option value="unfilled">Belum Mengisi</option>
                        <option value="completed">Sudah Selesai</option>
                      </select>
                    </div>

                    <div className="hidden">
                      <select>
                        {uniqueProdis.map((p) => (
                          <option key={p} value={p}>
                            {p}
                          </option>
                        ))}
                      </select>
                      <ChevronDown className="w-3.5 h-3.5 text-[#7C6FA6] pointer-events-none" />
                    </div>
                  </div>

                  <button
                    onClick={handleExportCSV}
                    className="nav-pill-active w-full sm:w-auto px-6 py-2.5 text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 hover:brightness-105 transition-all"
                  >
                    <Download className="w-4 h-4" />
                    <span>Ekspor Rekap CSV</span>
                  </button>
                </div>

                {/* Table Glass Panel */}
                <div className="glass-panel-ref p-6 sm:p-7">
                  <div className="max-h-[420px] overflow-y-auto overflow-x-auto pr-1">
                    <table className="w-full text-left text-xs">
                      <thead>
                        <tr className="border-b border-purple-200/60 text-[#1E1B4B] font-extrabold text-[12px]">
                          <th className="pb-4 px-3">Mahasiswa</th>
                          <th className="pb-4 px-3">Program Studi</th>
                          <th className="pb-4 px-3">Survey Kampus</th>
                          <th className="pb-4 px-3">Survey Dosen</th>
                          <th className="pb-4 px-3">Status</th>
                          <th className="pb-4 px-3 text-right">Aksi</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-purple-100/60">
                        {paginatedMonitoring.length === 0 ? (
                          <tr>
                            <td
                              colSpan={6}
                              className="py-12 text-center text-[#7C6FA6]"
                            >
                              <AlertCircle className="w-8 h-8 mx-auto mb-2 opacity-40 text-[#7C3AED]" />
                              <p className="font-semibold text-xs">
                                Tidak ada data mahasiswa yang cocok dengan
                                filter pencarian.
                              </p>
                            </td>
                          </tr>
                        ) : (
                          paginatedMonitoring.map(({ student, status }) => {
                            const hasFilledAny =
                              status.kampusCompleted ||
                              status.completedLecturers > 0
                            return (
                              <tr
                                key={student.id}
                                className="hover:bg-white/50 transition-colors"
                              >
                                <td className="py-4 px-3">
                                  <p className="font-extrabold text-[#1E1B4B] text-[13px]">
                                    {student.nama}
                                  </p>
                                  <span className="font-mono text-[11px] text-[#7C6FA6] font-semibold">
                                    {student.nim}
                                  </span>
                                </td>
                                <td className="py-4 px-3 text-[#524479] font-bold">
                                  {student.prodiNama}
                                </td>
                                <td className="py-4 px-3">
                                  {status.kampusCompleted ? (
                                    <span className="badge-selesai inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold text-[11px]">
                                      <CheckCircle2 className="w-3.5 h-3.5 text-[#10B981]" />{" "}
                                      Selesai
                                    </span>
                                  ) : (
                                    <span className="badge-belum inline-flex items-center gap-1.5 px-3 py-1 rounded-full font-bold text-[11px]">
                                      <Clock className="w-3.5 h-3.5 text-[#F59E0B]" />{" "}
                                      Belum
                                    </span>
                                  )}
                                </td>
                                <td className="py-4 px-3">
                                  <span className="font-black text-[#1E1B4B] text-[13px]">
                                    {status.completedLecturers} /{" "}
                                    {status.totalLecturers}
                                  </span>
                                  <span className="text-[11px] text-[#7C6FA6] ml-1.5 font-bold">
                                    Dosen
                                  </span>
                                </td>
                                <td className="py-4 px-3">
                                  {status.allCompleted ? (
                                    <span className="badge-selesai inline-flex items-center gap-1 px-3 py-1 rounded-full font-black text-[11px]">
                                      Tuntas
                                    </span>
                                  ) : (
                                    <span className="badge-status-alert inline-flex items-center gap-1 px-3 py-1 rounded-full font-bold text-[11px]">
                                      Belum Lengkap
                                    </span>
                                  )}
                                </td>
                                <td className="py-4 px-3 text-right">
                                  <div className="inline-flex items-center justify-end gap-1.5">
                                    {hasFilledAny && (
                                      <button
                                        onClick={() =>
                                          handleResetStudent(
                                            student.id,
                                            student.nama,
                                          )
                                        }
                                        className="w-8 h-8 rounded-xl text-amber-600 bg-white/70 hover:bg-amber-50 hover:text-amber-700 border border-white/80 inline-flex items-center justify-center shadow-xs transition-all cursor-pointer"
                                        title="Reset jawaban survey mahasiswa ini"
                                        aria-label={`Reset data survey ${student.nama}`}
                                      >
                                        <RotateCcw className="w-3.5 h-3.5" />
                                      </button>
                                    )}
                                    <button
                                      onClick={() =>
                                        handleDeleteStudent(
                                          student.id,
                                          student.nama,
                                        )
                                      }
                                      className="w-8 h-8 rounded-xl text-rose-500 bg-white/70 hover:bg-rose-50 hover:text-rose-600 border border-white/80 inline-flex items-center justify-center shadow-xs transition-all cursor-pointer"
                                      title="Hapus mahasiswa ini"
                                      aria-label={`Hapus mahasiswa ${student.nama}`}
                                    >
                                      <Trash2 className="w-4 h-4" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            )
                          })
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Pagination Controls */}
                  {filteredMonitoring.length > 0 && (
                    <div className="pt-6 mt-3 border-t border-purple-200/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                      <p className="text-[#524479] font-bold">
                        Menampilkan{" "}
                        <span className="text-[#1E1B4B]">{startIndex + 1}</span>{" "}
                        -{" "}
                        <span className="text-[#1E1B4B]">
                          {Math.min(
                            startIndex + ITEMS_PER_PAGE,
                            filteredMonitoring.length,
                          )}
                        </span>{" "}
                        dari{" "}
                        <span className="text-[#1E1B4B]">
                          {filteredMonitoring.length}
                        </span>{" "}
                        mahasiswa
                      </p>

                      <div className="flex items-center gap-1.5">
                        <button
                          onClick={() =>
                            setCurrentPage((p) => Math.max(p - 1, 1))
                          }
                          disabled={validCurrentPage === 1}
                          className="w-8 h-8 rounded-full bg-white/60 hover:bg-white text-[#1E1B4B] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-xs border border-white/80"
                          title="Halaman Sebelumnya"
                          aria-label="Halaman Sebelumnya"
                        >
                          <ChevronLeft className="w-4 h-4" />
                        </button>

                        <div className="flex items-center gap-1">
                          {getPaginationPages(validCurrentPage, totalPages).map(
                            (item, idx) => {
                              if (typeof item === "string") {
                                return (
                                  <span
                                    key={`ellipsis-${idx}`}
                                    className="w-8 h-8 flex items-center justify-center text-xs font-bold text-[#7C6FA6] select-none"
                                  >
                                    {item}
                                  </span>
                                )
                              }
                              return (
                                <button
                                  key={`page-${item}`}
                                  onClick={() => setCurrentPage(item)}
                                  className={`w-8 h-8 rounded-full font-black text-xs transition-all cursor-pointer ${
                                    validCurrentPage === item
                                      ? "bg-[#8B5CF6] text-white shadow-md shadow-purple-500/30"
                                      : "bg-white/50 text-[#524479] hover:bg-white hover:text-[#1E1B4B] border border-white/60"
                                  }`}
                                >
                                  {item}
                                </button>
                              )
                            },
                          )}
                        </div>

                        <button
                          onClick={() =>
                            setCurrentPage((p) => Math.min(p + 1, totalPages))
                          }
                          disabled={validCurrentPage === totalPages}
                          className="w-8 h-8 rounded-full bg-white/60 hover:bg-white text-[#1E1B4B] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-xs border border-white/80"
                          title="Halaman Berikutnya"
                          aria-label="Halaman Berikutnya"
                        >
                          <ChevronRight className="w-4 h-4" />
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* TAB 2: KELOLA PERIODE */}
            {activeTab === "periode" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="glass-panel-ref p-6">
                  <h3 className="text-xs font-black text-[#5B21B6] uppercase tracking-wider mb-1">
                    Buat Periode Baru
                  </h3>
                  <p className="text-[11px] text-[#7C6FA6] mb-3">
                    Tambahkan periode semester kuesioner baru untuk UISB.
                  </p>
                  <div className="flex gap-2.5">
                    <input
                      type="text"
                      placeholder="Misal: Semester Genap 2026/2027"
                      value={newPeriodName}
                      onChange={(e) => setNewPeriodName(e.target.value)}
                      className="pill-input flex-1 px-4 py-2.5 text-xs text-[#1E1B4B] bg-transparent focus:outline-none"
                    />
                    <button
                      onClick={handleCreatePeriod}
                      className="nav-pill-active px-5 py-2.5 text-xs font-black flex items-center gap-1.5 shadow-md shadow-purple-600/30"
                    >
                      <Plus className="w-4 h-4" />
                      <span>Simpan Periode</span>
                    </button>
                  </div>
                </div>

                <div className="glass-panel-ref p-6 space-y-3">
                  <h3 className="text-xs font-black text-[#5B21B6] uppercase tracking-wider mb-2">
                    Daftar Periode Survey
                  </h3>
                  {periods.map((p) => (
                    <div
                      key={p.id}
                      className={`p-4 rounded-2xl flex items-center justify-between transition-all ${
                        p.isActive
                          ? "bg-gradient-to-r from-purple-100/90 to-white/95 border-2 border-[#7C3AED]/40 shadow-sm"
                          : "glass-card-ref"
                      }`}
                    >
                      <div>
                        <h4 className="text-sm font-bold text-[#1E1B4B]">
                          {p.nama}
                        </h4>
                        <p className="text-[11px] text-[#7C6FA6] mt-0.5 font-medium">
                          {p.isActive
                            ? "🟢 Periode aktif saat ini (sedang dibuka untuk mahasiswa)"
                            : "⚪ Riwayat periode kuesioner"}
                        </p>
                      </div>
                      {!p.isActive ? (
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => handleActivatePeriod(p.id)}
                            className="nav-pill-inactive px-4 py-2 text-xs font-bold text-[#7C3AED] hover:text-[#5B21B6] cursor-pointer"
                          >
                            Jadikan Aktif
                          </button>
                          <button
                            onClick={() => handleDeletePeriod(p.id, p.nama)}
                            className="w-8 h-8 rounded-xl text-rose-500 bg-white/70 hover:bg-rose-50 hover:text-rose-600 border border-white/80 inline-flex items-center justify-center shadow-xs transition-all cursor-pointer"
                            title="Hapus periode ini"
                            aria-label={`Hapus periode ${p.nama}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      ) : (
                        <span className="text-xs font-bold text-[#047857] bg-emerald-100 border border-emerald-300 px-3.5 py-1.5 rounded-full flex items-center gap-1">
                          <Check className="w-3.5 h-3.5" /> Sedang Aktif
                        </span>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* TAB 3: BUTIR PERTANYAAN */}
            {activeTab === "pertanyaan" && (
              <div className="space-y-4 animate-in fade-in duration-200">
                <div className="glass-panel-ref p-6 relative z-20">
                  <h3 className="text-xs font-black text-[#5B21B6] uppercase tracking-wider mb-1">
                    Tambah Pertanyaan Kuesioner
                  </h3>
                  <p className="text-[11px] text-[#7C6FA6] mb-3">
                    Butir pertanyaan baru akan otomatis terhubung dengan periode
                    aktif saat ini.
                  </p>
                  <div className="space-y-3">
                    <input
                      type="text"
                      placeholder="Tuliskan teks butir pertanyaan..."
                      value={newQText}
                      onChange={(e) => setNewQText(e.target.value)}
                      className="pill-input w-full px-4 py-2.5 text-xs text-[#1E1B4B] bg-transparent focus:outline-none"
                    />
                    <div className="flex flex-wrap gap-2.5 text-xs items-center">
                      <select
                        value={newQForm}
                        onChange={(e) => setNewQForm(e.target.value as any)}
                        className="pill-input px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        <option value="kampus">Survey Kampus</option>
                        <option value="dosen">Survey Dosen</option>
                      </select>
                      {newQForm === "kampus" && (
                        <select
                          value={newQKategori}
                          onChange={(e) => setNewQKategori(e.target.value)}
                          className="pill-input px-4 py-2 text-xs font-bold cursor-pointer max-w-xs"
                        >
                          {KAMPUS_CATEGORIES.map((kat) => (
                            <option key={kat} value={kat}>
                              {kat}
                            </option>
                          ))}
                        </select>
                      )}
                      <select
                        value={newQType}
                        onChange={(e) => setNewQType(e.target.value as any)}
                        className="pill-input px-4 py-2 text-xs font-bold cursor-pointer"
                      >
                        <option value="skala">Skala 1 - 5</option>
                        <option value="teks">Teks / Komentar</option>
                      </select>
                      <label className="pill-input px-4 py-2 flex items-center gap-2 cursor-pointer text-xs font-bold text-[#1E1B4B]">
                        <input
                          type="checkbox"
                          checked={newQRequired}
                          onChange={(e) => setNewQRequired(e.target.checked)}
                          className="accent-[#7C3AED]"
                        />
                        <span>Wajib Dijawab</span>
                      </label>

                      {/* Dropdown Checkbox Sasaran Responden */}
                      <div className="relative" ref={targetDropdownRef}>
                        <button
                          type="button"
                          onClick={() => setIsTargetDropdownOpen((o) => !o)}
                          className={`pill-input px-4 py-2 text-xs font-bold text-[#1E1B4B] flex items-center gap-2 cursor-pointer transition-all ${
                            isTargetDropdownOpen
                              ? "ring-2 ring-[#7C3AED]/40 bg-white"
                              : ""
                          }`}
                        >
                          <span>
                            Sasaran:{" "}
                            {newQTargetRoles.length === RESPONDENT_ROLES.length
                              ? "Semua (3)"
                              : newQTargetRoles.length === 0
                                ? "Pilih Sasaran"
                                : newQTargetRoles
                                    .map(
                                      (r) =>
                                        RESPONDENT_ROLES.find(
                                          (x) => x.key === r,
                                        )?.label,
                                    )
                                    .join(", ")}
                          </span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 text-[#7C6FA6] transition-transform duration-200 ${
                              isTargetDropdownOpen
                                ? "rotate-180 text-[#7C3AED]"
                                : ""
                            }`}
                          />
                        </button>

                        {isTargetDropdownOpen && (
                          <div className="absolute left-0 mt-2 w-56 rounded-2xl bg-white/95 backdrop-blur-2xl p-2.5 z-40 shadow-2xl shadow-purple-900/15 border border-purple-200/80 space-y-1 animate-in fade-in zoom-in-95 duration-150">
                            <div className="flex items-center justify-between px-2 pb-1.5 mb-1 border-b border-purple-100">
                              <span className="text-[10px] font-black uppercase tracking-wider text-[#7C6FA6]">
                                Sasaran Responden
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setNewQTargetRoles(
                                    newQTargetRoles.length ===
                                      RESPONDENT_ROLES.length
                                      ? []
                                      : RESPONDENT_ROLES.map((r) => r.key),
                                  )
                                }
                                className="text-[10px] font-black text-[#7C3AED] hover:underline cursor-pointer"
                              >
                                {newQTargetRoles.length ===
                                RESPONDENT_ROLES.length
                                  ? "Kosongkan"
                                  : "Pilih Semua"}
                              </button>
                            </div>
                            {RESPONDENT_ROLES.map((r) => {
                              const checked = newQTargetRoles.includes(r.key)
                              return (
                                <label
                                  key={r.key}
                                  className={`flex items-center justify-between px-2.5 py-2 rounded-xl cursor-pointer text-xs font-bold transition-all ${
                                    checked
                                      ? "bg-purple-50/90 text-[#5B21B6]"
                                      : "text-[#1E1B4B] hover:bg-purple-50/40"
                                  }`}
                                >
                                  <div className="flex items-center gap-2.5">
                                    <input
                                      type="checkbox"
                                      checked={checked}
                                      onChange={() => {
                                        setNewQTargetRoles((prev) =>
                                          checked
                                            ? prev.filter(
                                                (item) => item !== r.key,
                                              )
                                            : [...prev, r.key],
                                        )
                                      }}
                                      className="accent-[#7C3AED] w-3.5 h-3.5 rounded cursor-pointer"
                                    />
                                    <span>{r.label}</span>
                                  </div>
                                  {checked && (
                                    <Check className="w-3.5 h-3.5 text-[#7C3AED]" />
                                  )}
                                </label>
                              )
                            })}
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="flex flex-wrap items-center gap-2 mt-2">
                      <button
                        onClick={handleAddQuestion}
                        className="nav-pill-active px-5 py-2.5 text-xs font-black flex items-center gap-1.5 shadow-md shadow-purple-600/30 cursor-pointer"
                      >
                        {editingQuestionId ? (
                          <Check className="w-4 h-4" />
                        ) : (
                          <Plus className="w-4 h-4" />
                        )}
                        <span>
                          {editingQuestionId
                            ? "Simpan Perubahan"
                            : "Tambah Butir Pertanyaan"}
                        </span>
                      </button>
                      {editingQuestionId && (
                        <button
                          type="button"
                          onClick={handleCancelEditQuestion}
                          className="nav-pill-inactive px-4 py-2.5 text-xs font-bold text-[#524479] hover:text-rose-600 cursor-pointer"
                        >
                          Batal Edit
                        </button>
                      )}
                    </div>
                  </div>
                </div>

                <div className="glass-panel-ref p-6 sm:p-7 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-white/60">
                    <div>
                      <h3 className="text-sm font-black text-[#1E1B4B]">
                        Daftar Pertanyaan Aktif
                      </h3>
                      <p className="text-[11px] text-[#7C6FA6] font-medium">
                        Kelola butir pertanyaan berdasarkan jenis kuesioner.
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-2">
                      <div className="flex items-center gap-1.5 bg-white/40 p-1 rounded-full border border-white/70">
                        {[
                          { key: "ALL", label: `Semua (${questions.length})` },
                          {
                            key: "kampus",
                            label: `Kampus (${questions.filter((q) => q.formType === "kampus").length})`,
                          },
                          {
                            key: "dosen",
                            label: `Dosen (${questions.filter((q) => q.formType === "dosen").length})`,
                          },
                        ].map((f) => (
                          <button
                            key={f.key}
                            type="button"
                            onClick={() => {
                              setQuestionFormFilter(
                                f.key as "ALL" | "kampus" | "dosen",
                              )
                              setQuestionKategoriFilter("ALL")
                              setQuestionPage(1)
                            }}
                            className={`px-3 py-1.5 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                              questionFormFilter === f.key
                                ? "bg-[#7C3AED] text-white shadow-sm"
                                : "text-[#524479] hover:text-[#1E1B4B]"
                            }`}
                          >
                            {f.label}
                          </button>
                        ))}
                      </div>
                      <select
                        value={questionKategoriFilter}
                        onChange={(e) => {
                          setQuestionKategoriFilter(e.target.value)
                          setQuestionPage(1)
                        }}
                        aria-label="Filter pertanyaan berdasarkan layanan"
                        className="bg-white/60 border border-white/80 rounded-full px-3 py-1.5 text-[11px] font-bold text-[#1E1B4B] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30 cursor-pointer max-w-[220px]"
                      >
                        <option value="ALL">Semua Layanan</option>
                        {Array.from(
                          new Set(
                            questions
                              .filter(
                                (q) =>
                                  questionFormFilter === "ALL" ||
                                  q.formType === questionFormFilter,
                              )
                              .map((q) => q.kategori?.trim())
                              .filter((k): k is string => Boolean(k)),
                          ),
                        ).map((kat) => (
                          <option key={kat} value={kat}>
                            {kat}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>
                  {(() => {
                    const filteredQuestions = questions.filter((q) => {
                      const matchForm =
                        questionFormFilter === "ALL" ||
                        q.formType === questionFormFilter
                      const matchKategori =
                        questionKategoriFilter === "ALL" ||
                        (q.kategori?.trim() || "") === questionKategoriFilter
                      return matchForm && matchKategori
                    })
                    const totalQPages =
                      Math.ceil(filteredQuestions.length / ITEMS_PER_PAGE) || 1
                    const validQPage = Math.min(
                      Math.max(questionPage, 1),
                      totalQPages,
                    )
                    const qStart = (validQPage - 1) * ITEMS_PER_PAGE
                    const paginatedQuestions = filteredQuestions.slice(
                      qStart,
                      qStart + ITEMS_PER_PAGE,
                    )

                    return (
                      <>
                        <div className="max-h-[410px] overflow-y-auto pr-1.5 space-y-3">
                          {paginatedQuestions.map((q, idx) => (
                            <div
                              key={q.id}
                              className="glass-card-ref p-4 flex items-start justify-between gap-3 text-xs"
                            >
                              <div className="flex items-start gap-3 flex-1">
                                <span className="w-7 h-7 rounded-full flex items-center justify-center font-black text-[#7C3AED] border-2 border-[#D4AF37] shrink-0 text-xs bg-white shadow-xs">
                                  {qStart + idx + 1}
                                </span>
                                <div className="flex-1">
                                  <p className="font-bold text-[#1E1B4B] leading-relaxed">
                                    {q.teks}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-2 mt-2 text-[10px] text-[#7C6FA6] font-bold">
                                    <span className="uppercase text-[#7C3AED] bg-purple-100 px-2 py-0.5 rounded-md">
                                      {q.formType}
                                    </span>
                                    {q.kategori && (
                                      <span className="text-[#5B21B6] bg-purple-50 border border-purple-200 px-2 py-0.5 rounded-md">
                                        {q.kategori}
                                      </span>
                                    )}
                                    <span>
                                      Tipe:{" "}
                                      {q.tipe === "skala"
                                        ? "Skala 1-5"
                                        : "Esai/Teks"}
                                    </span>
                                    <span>
                                      • {q.wajib ? "Wajib" : "Opsional"}
                                    </span>
                                    <span>
                                      • Sasaran:{" "}
                                      {!q.targetRoles ||
                                      q.targetRoles.length === 3
                                        ? "Semua"
                                        : q.targetRoles
                                            .map(
                                              (r) =>
                                                RESPONDENT_ROLES.find(
                                                  (x) => x.key === r,
                                                )?.label || r,
                                            )
                                            .join(", ")}
                                    </span>
                                  </div>
                                </div>
                              </div>
                              <div className="flex items-center gap-1.5 shrink-0">
                                <button
                                  onClick={() => handleEditQuestion(q)}
                                  className="w-8 h-8 rounded-xl text-[#7C3AED] bg-white/70 hover:bg-purple-50 hover:text-[#5B21B6] border border-white/80 inline-flex items-center justify-center shadow-xs transition-all cursor-pointer"
                                  title="Edit pertanyaan ini"
                                  aria-label="Edit pertanyaan"
                                >
                                  <Pencil className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  onClick={() => handleDeleteQuestion(q.id)}
                                  className="w-8 h-8 rounded-xl text-rose-500 bg-white/70 hover:bg-rose-50 hover:text-rose-600 border border-white/80 inline-flex items-center justify-center shadow-xs transition-all cursor-pointer"
                                  title="Hapus pertanyaan ini"
                                  aria-label="Hapus pertanyaan"
                                >
                                  <Trash2 className="w-4 h-4" />
                                </button>
                              </div>
                            </div>
                          ))}
                        </div>

                        {questions.length > 0 && (
                          <div className="pt-5 mt-2 border-t border-purple-200/50 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs">
                            <p className="text-[#524479] font-bold">
                              Menampilkan{" "}
                              <span className="text-[#1E1B4B]">
                                {qStart + 1}
                              </span>{" "}
                              -{" "}
                              <span className="text-[#1E1B4B]">
                                {Math.min(
                                  qStart + ITEMS_PER_PAGE,
                                  questions.length,
                                )}
                              </span>{" "}
                              dari{" "}
                              <span className="text-[#1E1B4B]">
                                {questions.length}
                              </span>{" "}
                              pertanyaan
                            </p>

                            <div className="flex items-center gap-1.5">
                              <button
                                onClick={() =>
                                  setQuestionPage((p) => Math.max(p - 1, 1))
                                }
                                disabled={validQPage === 1}
                                className="w-8 h-8 rounded-full bg-white/60 hover:bg-white text-[#1E1B4B] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-xs border border-white/80 cursor-pointer"
                                title="Halaman Sebelumnya"
                                aria-label="Halaman Sebelumnya"
                              >
                                <ChevronLeft className="w-4 h-4" />
                              </button>

                              <div className="flex items-center gap-1">
                                {getPaginationPages(
                                  validQPage,
                                  totalQPages,
                                ).map((item, idx) => {
                                  if (typeof item === "string") {
                                    return (
                                      <span
                                        key={`q-ellipsis-${idx}`}
                                        className="w-8 h-8 flex items-center justify-center text-xs font-bold text-[#7C6FA6] select-none"
                                      >
                                        {item}
                                      </span>
                                    )
                                  }
                                  return (
                                    <button
                                      key={`q-page-${item}`}
                                      onClick={() => setQuestionPage(item)}
                                      className={`w-8 h-8 rounded-full font-black text-xs transition-all cursor-pointer ${
                                        validQPage === item
                                          ? "bg-[#8B5CF6] text-white shadow-md shadow-purple-500/30"
                                          : "bg-white/50 text-[#524479] hover:bg-white hover:text-[#1E1B4B] border border-white/60"
                                      }`}
                                    >
                                      {item}
                                    </button>
                                  )
                                })}
                              </div>

                              <button
                                onClick={() =>
                                  setQuestionPage((p) =>
                                    Math.min(p + 1, totalQPages),
                                  )
                                }
                                disabled={validQPage === totalQPages}
                                className="w-8 h-8 rounded-full bg-white/60 hover:bg-white text-[#1E1B4B] disabled:opacity-30 disabled:cursor-not-allowed flex items-center justify-center transition-all shadow-xs border border-white/80 cursor-pointer"
                                title="Halaman Berikutnya"
                                aria-label="Halaman Berikutnya"
                              >
                                <ChevronRight className="w-4 h-4" />
                              </button>
                            </div>
                          </div>
                        )}
                      </>
                    )
                  })()}
                </div>
              </div>
            )}

            {/* TAB 4: IMPOR & EKSPOR DATA */}
            {activeTab === "impor" && (
              <div className="space-y-6 animate-in fade-in duration-200">
                {importNotice && (
                  <div className="glass-panel-ref p-4 text-xs font-bold text-emerald-900 bg-emerald-100/90 border border-emerald-300 flex items-center gap-2">
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>{importNotice}</span>
                  </div>
                )}

                {importError && (
                  <div className="glass-panel-ref p-4 text-xs font-bold text-rose-900 bg-rose-100/90 border border-rose-300 flex items-center gap-2">
                    <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
                    <span>{importError}</span>
                  </div>
                )}

                {/* Section 1: Impor Data Mahasiswa */}
                <div className="glass-panel-ref p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/60">
                    <div>
                      <h3 className="text-sm font-black text-[#1E1B4B] flex items-center gap-2">
                        <Users className="w-4 h-4 text-[#7C3AED]" />
                        <span>Impor Data Mahasiswa (Excel / CSV)</span>
                      </h3>
                      <p className="text-xs text-[#524479] mt-0.5">
                        Format kolom wajib:{" "}
                        <code className="bg-purple-100 text-[#5B21B6] px-1.5 py-0.5 rounded font-black">
                          nim, nama, tgl lahir, prodi
                        </code>
                      </p>
                    </div>
                    <span className="text-[10px] text-emerald-800 bg-emerald-100 border border-emerald-300 px-3 py-1 rounded-full font-bold w-fit">
                      Akun Langsung Aktif
                    </span>
                  </div>

                  <div className="p-3.5 rounded-2xl bg-purple-50/70 border border-purple-200/80 text-xs text-[#524479]">
                    💡 <strong>Password Default Mahasiswa:</strong> Tanggal
                    lahir yang diimpor otomatis dijadikan password default login
                    setiap mahasiswa (contoh tanggal{" "}
                    <code className="font-bold text-[#5B21B6]">14-05-2003</code>{" "}
                    login dengan password{" "}
                    <code className="font-bold text-[#5B21B6]">14052003</code>).
                  </div>

                  {/* Upload Excel Button */}
                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                    <input
                      type="file"
                      ref={studentFileRef}
                      onChange={handleUploadExcelStudents}
                      accept=".xlsx, .xls"
                      className="hidden"
                      id="excel-students-input"
                    />
                    <label
                      htmlFor="excel-students-input"
                      className="nav-pill-active px-5 py-3 text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-600/30 w-full sm:w-auto hover:brightness-105 transition-all"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                      <span>Upload File Excel Mahasiswa (.xlsx, .xls)</span>
                    </label>
                    <span className="text-xs text-[#7C6FA6] font-medium">
                      atau paste format CSV di bawah:
                    </span>
                  </div>

                  <textarea
                    rows={3}
                    value={csvStudents}
                    onChange={(e) => setCsvStudents(e.target.value)}
                    placeholder="nim,nama,tgl lahir,prodi&#10;2301004,Dewi Lestari,14-05-2003,Sistem Informasi&#10;2302004,Reza Rahadian,20-08-2002,Informatika"
                    className="pill-input w-full p-3.5 text-xs font-mono text-[#1E1B4B] bg-transparent resize-none focus:outline-none rounded-2xl"
                  />

                  <button
                    onClick={handleImportStudents}
                    className="nav-pill-inactive px-5 py-2.5 text-xs font-black flex items-center gap-2 cursor-pointer hover:bg-white"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Proses Teks CSV Mahasiswa</span>
                  </button>
                </div>

                {/* Section 2: Impor Data Dosen */}
                <div className="glass-panel-ref p-6 space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-3 border-b border-white/60">
                    <div>
                      <h3 className="text-sm font-black text-[#1E1B4B] flex items-center gap-2">
                        <Upload className="w-4 h-4 text-[#7C3AED]" />
                        <span>Impor Data Dosen (Excel / CSV)</span>
                      </h3>
                      <p className="text-xs text-[#524479] mt-0.5">
                        Format kolom:{" "}
                        <code className="bg-purple-100 text-[#5B21B6] px-1.5 py-0.5 rounded font-black">
                          nama, prodi
                        </code>{" "}
                        (ketik{" "}
                        <code className="bg-purple-100 text-[#5B21B6] px-1 py-0.5 rounded font-black">
                          MKU
                        </code>{" "}
                        untuk dosen umum lintas prodi).
                      </p>
                    </div>
                  </div>

                  {/* Upload Excel Button */}
                  <div className="flex flex-col sm:flex-row items-center gap-3 pt-1">
                    <input
                      type="file"
                      ref={lecturerFileRef}
                      onChange={handleUploadExcelLecturers}
                      accept=".xlsx, .xls"
                      className="hidden"
                      id="excel-lecturers-input"
                    />
                    <label
                      htmlFor="excel-lecturers-input"
                      className="nav-pill-active px-5 py-3 text-xs font-black flex items-center justify-center gap-2 cursor-pointer shadow-lg shadow-purple-600/30 w-full sm:w-auto hover:brightness-105 transition-all"
                    >
                      <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                      <span>Upload File Excel Dosen (.xlsx, .xls)</span>
                    </label>
                    <span className="text-xs text-[#7C6FA6] font-medium">
                      atau paste format CSV di bawah:
                    </span>
                  </div>

                  <textarea
                    rows={3}
                    value={csvLecturers}
                    onChange={(e) => setCsvLecturers(e.target.value)}
                    placeholder="nip,nama,tgl lahir,prodi (atau nama,prodi)&#10;198503122015041001,Dr. Anhar M.Pd (Kewirausahaan),12-03-1985,MKU&#10;198807202018011002,Ir. Surya M.Kom (Pemrograman Web),20-07-1988,Teknik Informatika"
                    className="pill-input w-full p-3.5 text-xs font-mono text-[#1E1B4B] bg-transparent resize-none focus:outline-none rounded-2xl"
                  />

                  <button
                    onClick={handleImportLecturers}
                    className="nav-pill-inactive px-5 py-2.5 text-xs font-black flex items-center gap-2 cursor-pointer hover:bg-white"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Proses Teks CSV Dosen</span>
                  </button>
                </div>

                {/* Impor Tendik */}
                <div className="glass-card-ref p-6 space-y-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-amber-100 text-amber-700">
                      <Users className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-base font-black text-[#1E1B4B]">
                        Impor Data Tendik
                      </h3>
                      <p className="text-xs text-[#7C6FA6] font-medium">
                        Upload file Excel atau paste CSV (kolom: NIP, Nama, Tgl
                        Lahir, Unit). Login menggunakan NIP dan password dari
                        tanggal lahir.
                      </p>
                    </div>
                  </div>

                  <div className="flex flex-wrap items-center gap-3">
                    <label className="nav-pill-active px-5 py-2.5 text-xs font-black flex items-center gap-2 cursor-pointer">
                      <input
                        type="file"
                        accept=".xlsx,.xls"
                        onChange={handleImportTendikExcel}
                        className="hidden"
                      />
                      <FileSpreadsheet className="w-4 h-4 text-emerald-300" />
                      <span>Upload File Excel Tendik (.xlsx, .xls)</span>
                    </label>
                    <span className="text-xs text-[#7C6FA6] font-medium">
                      atau paste format CSV di bawah:
                    </span>
                  </div>

                  <textarea
                    rows={3}
                    value={csvTendik}
                    onChange={(e) => setCsvTendik(e.target.value)}
                    placeholder="nip,nama,tgl lahir,unit&#10;199001012020011001,Budi Santoso,01-01-1990,BAAK&#10;199205142021022002,Siti Aminah,14-05-1992,Keuangan"
                    className="pill-input w-full p-3.5 text-xs font-mono text-[#1E1B4B] bg-transparent resize-none focus:outline-none rounded-2xl"
                  />

                  <button
                    onClick={handleImportTendik}
                    className="nav-pill-inactive px-5 py-2.5 text-xs font-black flex items-center gap-2 cursor-pointer hover:bg-white"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Proses Teks CSV Tendik</span>
                  </button>
                </div>

                {/* Hapus Semua Data */}
                <div className="glass-card-ref p-6 border border-rose-200/80 bg-rose-50/40 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div className="flex items-center gap-3">
                    <div className="p-2.5 rounded-2xl bg-rose-100 text-rose-600 shrink-0">
                      <Trash2 className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className="text-sm font-black text-rose-950">
                        Hapus Semua Data Pengguna
                      </h3>
                      <p className="text-xs text-rose-800/80 font-medium">
                        Pilih kategori data yang ingin dihapus permanen dari
                        database.
                      </p>
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <select
                      value={bulkDeleteTarget}
                      onChange={(e) =>
                        setBulkDeleteTarget(
                          e.target.value as "mahasiswa" | "dosen" | "tendik",
                        )
                      }
                      aria-label="Pilih kategori data yang akan dihapus"
                      className="pill-input px-4 py-2 text-xs font-bold text-[#1E1B4B] bg-white/80 cursor-pointer focus:outline-none"
                    >
                      <option value="mahasiswa">Mahasiswa</option>
                      <option value="dosen">Dosen</option>
                      <option value="tendik">Tendik</option>
                    </select>
                    <button
                      type="button"
                      onClick={async () => {
                        const label =
                          bulkDeleteTarget === "mahasiswa"
                            ? "Mahasiswa"
                            : bulkDeleteTarget === "dosen"
                              ? "Dosen"
                              : "Tendik"
                        if (
                          !window.confirm(
                            `Yakin ingin menghapus SEMUA data ${label} beserta akun loginnya? Tindakan ini tidak dapat dibatalkan.`,
                          )
                        )
                          return
                        try {
                          const res =
                            await api.bulkDeleteUsers(bulkDeleteTarget)
                          await refreshAll()
                          showToast(
                            "success",
                            `Berhasil menghapus ${res.deleted} data ${label}.`,
                          )
                        } catch (err: unknown) {
                          showToast(
                            "error",
                            err instanceof Error
                              ? err.message
                              : `Gagal menghapus data ${label}.`,
                          )
                        }
                      }}
                      className="px-4 py-2 rounded-full bg-rose-600 hover:bg-rose-700 text-white text-xs font-black flex items-center gap-1.5 cursor-pointer transition-colors shadow-xs"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus Semua</span>
                    </button>
                  </div>
                </div>
              </div>
            )}
          </main>
        </div>
      </div>

      {/* Toast Notifikasi Impor */}
      {toast && (
        <div
          role="status"
          aria-live="polite"
          className={`fixed top-5 right-5 z-[60] max-w-sm glass-panel-ref px-4 py-3.5 flex items-center gap-3 shadow-2xl border animate-in fade-in slide-in-from-top-3 duration-200 ${
            toast.type === "success"
              ? "!bg-emerald-50/90 border-emerald-300 text-emerald-900"
              : "!bg-rose-50/90 border-rose-300 text-rose-900"
          }`}
        >
          {toast.type === "success" ? (
            <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0" />
          ) : (
            <AlertCircle className="w-5 h-5 text-rose-600 shrink-0" />
          )}
          <span className="text-xs font-bold leading-snug flex-1">
            {toast.message}
          </span>
          <button
            onClick={() => setToast(null)}
            className="p-1 rounded-lg hover:bg-black/5 transition-colors cursor-pointer shrink-0"
            aria-label="Tutup notifikasi"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  )
}
