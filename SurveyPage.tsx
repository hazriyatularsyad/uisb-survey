import React, { useState, useEffect } from "react"
import {
  ArrowLeft,
  Send,
  AlertTriangle,
  Building2,
  UserCheck,
} from "lucide-react"
import { api } from "../lib/api"
import {
  Question,
  FormType,
  SubmissionAnswer,
  KAMPUS_CATEGORIES,
} from "../lib/api/types"
import { QuestionField } from "../components/QuestionField"
import { SuccessDialog } from "../components/SuccessDialog"

interface SurveyPageProps {
  formType: FormType
  lecturerId?: string
  lecturerName?: string
  onBack: () => void
  onFinishFlow: (nextTarget?: {
    formType: FormType
    lecturerId?: string
    lecturerName?: string
  }) => void
}

export const SurveyPage: React.FC<SurveyPageProps> = ({
  formType,
  lecturerId,
  lecturerName,
  onBack,
  onFinishFlow,
}) => {
  const [questions, setQuestions] = useState<Question[]>([])
  const [answers, setAnswers] = useState<Record<string, number | string>>({})
  const [saran, setSaran] = useState("")
  const [saranError, setSaranError] = useState(false)
  const [isLoading, setIsLoading] = useState(true)
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const [showSuccess, setShowSuccess] = useState(false)
  const [nextTarget, setNextTarget] = useState<{
    formType: FormType
    lecturerId?: string
    lecturerName?: string
  } | null>(null)

  // command: reset-answers-on-form-or-lecturer-change
  const [unansweredIds, setUnansweredIds] = useState<string[]>([])

  useEffect(() => {
    async function loadData() {
      setIsLoading(true)
      // Reset isian jawaban, pesan error, dan status alert saat berganti dosen atau tipe form
      setAnswers({})
      setUnansweredIds([])
      setErrorMessage(null)
      window.scrollTo({ top: 0, behavior: "smooth" })

      const qList = await api.getQuestions(formType)
      setQuestions(qList)
      setIsLoading(false)
    }
    loadData()
  }, [formType, lecturerId])

  const handleAnswerChange = (qId: string, val: number | string) => {
    setAnswers((prev) => ({ ...prev, [qId]: val }))
    // Hapus alert error pada butir pertanyaan jika pengguna sudah memilih jawaban
    setUnansweredIds((prev) => prev.filter((id) => id !== qId))
  }

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setErrorMessage(null)

    // Validasi pertanyaan wajib
    const unansweredRequired = questions.filter(
      (q) => q.wajib && (answers[q.id] === undefined || answers[q.id] === ""),
    )

    if (unansweredRequired.length > 0) {
      const missingIds = unansweredRequired.map((q) => q.id)
      setUnansweredIds(missingIds)
      setErrorMessage(
        `Harap jawab ${unansweredRequired.length} pertanyaan wajib yang ditandai merah (*).`,
      )

      // Scroll halus otomatis ke pertanyaan pertama yang belum diisi
      const firstEl = document.getElementById(`question-${missingIds[0]}`)
      if (firstEl) {
        firstEl.scrollIntoView({ behavior: "smooth", block: "center" })
      }
      return
    }

    setUnansweredIds([])

    if (formType === "kampus" && !saran.trim()) {
      setSaranError(true)
      setErrorMessage("Mohon isi Kotak Saran & Masukan terlebih dahulu.")
      return
    }
    setSaranError(false)

    setIsSubmitting(true)
    try {
      const formattedAnswers: SubmissionAnswer[] = questions
        .filter((q) => answers[q.id] !== undefined && answers[q.id] !== "")
        .map((q) => ({
          questionId: q.id,
          nilai: q.tipe === "skala" ? Number(answers[q.id]) : undefined,
          teks: q.tipe === "teks" ? String(answers[q.id]) : undefined,
        }))

      const res = await api.submitSurvey(formType, formattedAnswers, lecturerId)

      if (!res.success) {
        setErrorMessage(res.error || "Gagal mengirimkan survey")
        setIsSubmitting(false)
        return
      }

      // Tentukan target survey berikutnya yang belum diisi
      const currentUser = api.getCurrentUser()
      if (currentUser?.student) {
        const status = await api.getSurveyStatus(currentUser.student.id)
        const lecturers = await api.getLecturersForStudent(
          currentUser.student.id,
        )
        const uncompletedLecturer = lecturers.find(
          (l) => !l.completed && l.lecturer.id !== lecturerId,
        )

        if (!status.kampusCompleted && formType !== "kampus") {
          setNextTarget({ formType: "kampus" })
        } else if (uncompletedLecturer) {
          setNextTarget({
            formType: "dosen",
            lecturerId: uncompletedLecturer.lecturer.id,
            lecturerName: uncompletedLecturer.lecturer.nama,
          })
        } else {
          setNextTarget(null)
        }
      }

      setShowSuccess(true)
    } finally {
      setIsSubmitting(false)
    }
  }

  // Progress counter
  const answeredCount = questions.filter(
    (q) => answers[q.id] !== undefined && answers[q.id] !== "",
  ).length

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center p-4">
        <div className="glass-card-ref p-6 flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-[#1E1B4B]">
            Memuat butir pertanyaan survey...
          </p>
        </div>
      </div>
    )
  }

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden p-3 sm:p-5 lg:p-8">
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

      <div className="w-full max-w-3xl mx-auto space-y-6 pb-24">
        {/* ========================================================
            1. TOP HEADER & GUIDANCE PANEL
           ======================================================== */}
        <header className="glass-panel-ref p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            {/* command: back-to-dashboard-button */}
            <button
              onClick={onBack}
              className="nav-pill-inactive px-4 py-2 text-xs font-bold flex items-center gap-2 cursor-pointer hover:text-[#7C3AED]"
              title="Kembali ke Dashboard"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Kembali ke Dashboard</span>
            </button>

            <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-gradient-to-r from-purple-100 to-purple-200 text-[#5B21B6] border border-purple-300/80 shadow-2xs flex items-center gap-1.5">
              {formType === "kampus" ? (
                <Building2 className="w-3 h-3" />
              ) : (
                <UserCheck className="w-3 h-3" />
              )}
              <span>
                {formType === "kampus" ? "Survey Kampus" : "Survey Dosen"}
              </span>
            </span>
          </div>

          <div>
            <h1 className="text-lg sm:text-xl font-black text-[#1E1B4B] tracking-tight">
              {formType === "kampus"
                ? "Kuesioner Fasilitas & Layanan Kampus"
                : lecturerName}
            </h1>
            <p className="text-xs text-[#524479] mt-1 font-medium">
              {formType === "kampus"
                ? "Penilaian kualitas sarana prasarana, fasilitas lab, dan layanan akademik UISB."
                : "Berikan evaluasi yang jujur, konstruktif, dan objektif untuk proses pembelajaran."}
            </p>
          </div>

          {/* Progress Indicator */}
          <div className="pt-2 border-t border-white/60">
            <div className="flex items-center justify-between text-xs font-bold mb-1.5 text-[#524479]">
              <span>Progres Pengisian:</span>
              <span className="font-black text-[#1E1B4B]">
                {answeredCount} dari {questions.length} terjawab
              </span>
            </div>
            <div className="w-full bg-purple-200/50 rounded-full h-2 overflow-hidden border border-white/60">
              <div
                className="bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] h-full rounded-full transition-all duration-300"
                style={{
                  width: `${questions.length > 0 ? (answeredCount / questions.length) * 100 : 0}%`,
                }}
              />
            </div>
          </div>

          {/* Disclaimer Keterangan Skala Penilaian */}
          <div className="pt-3 border-t border-white/60">
            <p className="text-[10px] font-black uppercase tracking-wider text-[#5B21B6] mb-2.5">
              Panduan Skala Penilaian (1 - 5):
            </p>
            <div className="grid grid-cols-2 sm:grid-cols-5 gap-2 text-[11px]">
              {[
                {
                  num: 1,
                  label: "Sangat Tidak Puas",
                  badge: "bg-rose-100 text-rose-700 border-rose-200",
                },
                {
                  num: 2,
                  label: "Tidak Puas",
                  badge: "bg-orange-100 text-orange-700 border-orange-200",
                },
                {
                  num: 3,
                  label: "Cukup Puas",
                  badge: "bg-amber-100 text-amber-700 border-amber-200",
                },
                {
                  num: 4,
                  label: "Puas",
                  badge: "bg-sky-100 text-sky-700 border-sky-200",
                },
                {
                  num: 5,
                  label: "Sangat Puas",
                  badge: "bg-emerald-100 text-emerald-700 border-emerald-200",
                },
              ].map((item) => (
                <div
                  key={item.num}
                  className="p-2.5 rounded-xl bg-white/75 border border-white/90 shadow-2xs flex items-center gap-2"
                >
                  <span
                    className={`w-6 h-6 rounded-lg border font-black text-xs flex items-center justify-center shrink-0 ${item.badge}`}
                  >
                    {item.num}
                  </span>
                  <span className="font-bold text-[#1E1B4B] leading-tight">
                    {item.label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </header>

        {/* Error Alert */}
        {errorMessage && (
          <div className="p-4 rounded-2xl bg-rose-100/90 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2.5 shadow-md shadow-rose-600/10 animate-in fade-in">
            <AlertTriangle className="w-5 h-5 shrink-0 text-rose-600" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* ========================================================
            2. QUESTIONS LIST & SUBMISSION
           ======================================================== */}
        <form onSubmit={handleSubmit} className="space-y-8">
          {formType === "kampus" ? (
            (() => {
              let runningIndex = 0
              const knownCategories = [...KAMPUS_CATEGORIES] as string[]
              const extraCategories = Array.from(
                new Set(
                  questions
                    .map((q) => q.kategori || "Lainnya")
                    .filter((k) => !knownCategories.includes(k)),
                ),
              )
              const allGroups = [...knownCategories, ...extraCategories]
              let aspectNumber = 0

              return allGroups.map((kat) => {
                const groupQuestions = questions.filter(
                  (q) => (q.kategori || "Lainnya") === kat,
                )
                if (groupQuestions.length === 0) return null
                aspectNumber++
                const groupAnswered = groupQuestions.filter(
                  (q) => answers[q.id] !== undefined && answers[q.id] !== "",
                ).length
                const isGroupComplete = groupAnswered === groupQuestions.length

                return (
                  <section
                    key={kat}
                    className="glass-panel-ref p-5 sm:p-7 space-y-4 border border-white/90 shadow-xl shadow-purple-900/10"
                  >
                    {/* Header Box Kategori */}
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pb-4 border-b border-white/70">
                      <div className="flex items-center gap-3">
                        <span className="w-8 h-8 rounded-xl bg-gradient-to-br from-[#8B5CF6] to-[#6D28D9] text-white text-xs font-black flex items-center justify-center shadow-md shadow-purple-600/25 shrink-0">
                          {aspectNumber}
                        </span>
                        <div>
                          <span className="text-[10px] font-black uppercase tracking-wider text-[#7C6FA6]">
                            Aspek Layanan Kampus
                          </span>
                          <h2 className="text-sm sm:text-base font-black text-[#1E1B4B] tracking-tight">
                            {kat}
                          </h2>
                        </div>
                      </div>

                      <span
                        className={`text-[11px] font-black px-3 py-1 rounded-full self-start sm:self-auto border ${
                          isGroupComplete
                            ? "bg-emerald-100/90 text-emerald-700 border-emerald-300/80"
                            : "bg-white/70 text-[#5B21B6] border-white/90"
                        }`}
                      >
                        {groupAnswered} / {groupQuestions.length} Terjawab
                      </span>
                    </div>

                    {/* Daftar Pertanyaan dalam Box Kategori */}
                    <div className="space-y-3">
                      {groupQuestions.map((q) => {
                        const currentIdx = runningIndex++
                        return (
                          <QuestionField
                            key={q.id}
                            question={q}
                            index={currentIdx}
                            value={answers[q.id]}
                            onChange={(val) => handleAnswerChange(q.id, val)}
                            hasError={unansweredIds.includes(q.id)}
                            showNumber={false}
                          />
                        )
                      })}
                    </div>
                  </section>
                )
              })
            })()
          ) : (
            <div className="space-y-4">
              {questions.map((q, idx) => (
                <QuestionField
                  key={q.id}
                  question={q}
                  index={idx}
                  value={answers[q.id]}
                  onChange={(val) => handleAnswerChange(q.id, val)}
                  hasError={unansweredIds.includes(q.id)}
                />
              ))}
            </div>
          )}

          {/* Kotak Saran (khusus Survey Kampus) */}
          {formType === "kampus" && (
            <section
              className={`glass-card-ref p-5 sm:p-6 space-y-3 ${
                saranError ? "border-rose-400 ring-2 ring-rose-300/60" : ""
              }`}
            >
              <div>
                <h3 className="text-sm font-black text-[#1E1B4B]">
                  Kotak Saran &amp; Masukan{" "}
                  <span className="text-rose-500">*</span>
                </h3>
                <p className="text-xs text-[#7C6FA6] font-medium mt-0.5">
                  Sampaikan saran atau masukan Anda untuk peningkatan fasilitas
                  dan layanan kampus UISB.
                </p>
              </div>
              <textarea
                rows={4}
                required
                value={saran}
                onChange={(e) => {
                  setSaran(e.target.value)
                  if (saranError && e.target.value.trim()) {
                    setSaranError(false)
                  }
                }}
                placeholder="Tuliskan saran atau masukan Anda di sini..."
                className="pill-input w-full p-3.5 text-xs text-[#1E1B4B] placeholder:text-[#7C6FA6] bg-white/60 rounded-2xl resize-none focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/30"
              />
            </section>
          )}

          {/* Sticky Submit Bar */}
          <div className="sticky bottom-4 pt-4 z-20">
            <div className="glass-panel-ref p-3.5 shadow-2xl backdrop-blur-2xl border border-white/90">
              <button
                type="submit"
                disabled={isSubmitting}
                className="nav-pill-active w-full py-3.5 text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-purple-600/35 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-105 transition-all"
              >
                {isSubmitting ? (
                  <span>Mengirimkan Jawaban...</span>
                ) : (
                  <>
                    <Send className="w-4 h-4" />
                    <span>Kirim Jawaban Survey</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </form>
      </div>

      {/* Success Dialog */}
      <SuccessDialog
        isOpen={showSuccess}
        hasNextSurvey={!!nextTarget}
        nextSurveyLabel={
          nextTarget?.formType === "kampus"
            ? "Lanjut ke Survey Kampus"
            : `Lanjut ke Dosen: ${nextTarget?.lecturerName?.split(" ")[0] || "Berikutnya"}`
        }
        onContinue={() => {
          setShowSuccess(false)
          if (nextTarget) {
            onFinishFlow(nextTarget)
          } else {
            onFinishFlow()
          }
        }}
        onLater={() => {
          setShowSuccess(false)
          onFinishFlow()
        }}
      />
    </div>
  )
}
