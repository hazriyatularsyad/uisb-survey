// command: public-results-comp-match
import React, { useState, useEffect, useMemo } from "react"
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  LabelList,
  PieChart,
  Pie,
  LineChart,
  Line,
  Legend,
} from "recharts"
import { ArrowLeft, Search } from "lucide-react"
import { motion } from "framer-motion"

interface QuestionBreakdown {
  code: string
  teks: string
  averageScore: number
  responseCount: number
  byRole: {
    mahasiswa: number
    dosen: number
    tendik: number
  }
}

interface CategoryResult {
  kategori: string
  averageScore: number
  responseCount: number
  distribution: Record<number, number>
  questions?: QuestionBreakdown[]
}

interface LecturerResult {
  lecturerId: string
  nama: string
  prodiNama: string
  isMku: boolean
  averageScore: number
  evaluationCount: number
  distribution: Record<number, number>
}

interface PublicResultsData {
  period: { id: string; nama: string } | null
  summary: {
    totalSubmissions: number
    kampusRespondents: number
    dosenEvaluations: number
    overallCampusAvg: number
    overallLecturerAvg: number
  }
  campusByCategory: CategoryResult[]
  lecturerRatings: LecturerResult[]
}

interface PublicResultsPageProps {
  onGoToLogin?: () => void
}

const PRIMARY_BRIGHT = "#A855F7"
const PRIMARY_SOFT = "#C4B5FD"
const SECONDARY = "#BE900B"
const GOLD_BRIGHT = "#FCD34D"

const SCALE_LEGEND = [
  { num: 1, label: "Sangat Tidak Puas / Sangat Tidak Sesuai" },
  { num: 2, label: "Tidak Puas / Tidak Sesuai" },
  { num: 3, label: "Cukup Puas / Cukup Sesuai" },
  { num: 4, label: "Puas / Sesuai" },
  { num: 5, label: "Sangat Puas / Sangat Sesuai" },
]

type ChartKind = "horizontal-bar" | "radar" | "grouped-bar" | "gauge" | "line"

function getAspectChartKind(kategori: string): {
  kind: ChartKind
  label: string
} {
  const k = kategori.toLowerCase()
  if (k.includes("sarana pembelajaran"))
    return { kind: "radar", label: "Radar Chart" }
  if (k.includes("laboratorium") || k.includes("parkir"))
    return { kind: "grouped-bar", label: "Grouped Bar Chart" }
  if (
    k.includes("wi-fi") ||
    k.includes("sistem informasi") ||
    k.includes("sanitasi")
  )
    return { kind: "gauge", label: "Gauge Chart" }
  if (k.includes("aksesibilitas")) return { kind: "line", label: "Line Chart" }
  return { kind: "horizontal-bar", label: "Horizontal Bar Chart" }
}

const DarkGlassTooltip = ({
  active,
  payload,
  label,
}: {
  active?: boolean
  payload?: Array<{
    value: number
    name?: string
    payload: Record<string, any>
  }>
  label?: string
}) => {
  if (!active || !payload || payload.length === 0) return null
  const item = payload[0]
  const data = item.payload
  const count = data.responseCount ?? data.evaluationCount ?? 0

  return (
    <div className="rounded-xl bg-[#1D0B38]/95 backdrop-blur-xl border border-white/20 shadow-2xl p-3 text-xs min-w-[200px] text-white">
      <p className="font-bold text-white leading-snug">
        {data.teks || data.nama || data.kategori || label}
      </p>
      {data.prodiNama && (
        <p className="text-[10px] text-purple-200/75 mt-0.5">
          {data.prodiNama}
        </p>
      )}
      <div className="mt-2 pt-1.5 border-t border-white/15 space-y-1">
        <div className="flex items-center justify-between gap-4">
          <span className="text-purple-200/80">Skor Rata-rata</span>
          <span
            className="font-black tabular-nums"
            style={{ color: GOLD_BRIGHT }}
          >
            {Number(item.value).toFixed(2)} / 5.00
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="text-purple-200/80">Partisipasi</span>
          <span className="font-bold text-purple-100 tabular-nums">
            {count}
          </span>
        </div>
      </div>
    </div>
  )
}

const BENTO_ACCENTS = [
  {
    main: "#A855F7",
    soft: "#E9D5FF",
    glow: "rgba(168, 85, 247, 0.22)",
    badgeText: "#FFFFFF",
  },
  {
    main: "#FBBF24",
    soft: "#FDE68A",
    glow: "rgba(251, 191, 36, 0.22)",
    badgeText: "#1E0B3B",
  },
  {
    main: "#38BDF8",
    soft: "#BAE6FD",
    glow: "rgba(56, 189, 248, 0.22)",
    badgeText: "#082F49",
  },
  {
    main: "#34D399",
    soft: "#A7F3D0",
    glow: "rgba(52, 211, 153, 0.22)",
    badgeText: "#022C22",
  },
  {
    main: "#FB7185",
    soft: "#FECDD3",
    glow: "rgba(251, 113, 133, 0.22)",
    badgeText: "#4C0519",
  },
]

const AspectChartCard: React.FC<{
  cat: CategoryResult
  className?: string
  accentIndex?: number
}> = ({ cat, className = "", accentIndex = 0 }) => {
  const accent = BENTO_ACCENTS[accentIndex % BENTO_ACCENTS.length]
  const { kind } = getAspectChartKind(cat.kategori)
  const qData = (cat.questions || []).map((q, idx) => ({
    name: q.code || `Indikator ${idx + 1}`,
    teks: q.teks,
    averageScore: q.averageScore,
    scoreLabel: q.averageScore.toFixed(2),
    responseCount: q.responseCount,
    "Skor Indikator": q.averageScore,
    "Rata-rata Layanan": cat.averageScore,
  }))

  const gaugeValue = Math.min(Math.max(cat.averageScore, 0), 5)
  const gaugeData = [
    { name: "Skor", value: gaugeValue },
    { name: "Sisa", value: Math.max(5 - gaugeValue, 0) },
  ]

  return (
    <motion.div
      initial={{ opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={{
        duration: 0.48,
        delay: Math.min(accentIndex * 0.06, 0.3),
        ease: [0.22, 1, 0.36, 1],
      }}
      className={`rounded-3xl bg-[#16072B]/80 backdrop-blur-md border border-white/25 p-5 shadow-2xl shadow-black/40 flex flex-col justify-between space-y-3 hover:border-white/40 transition-colors relative overflow-hidden ${className}`}
      style={{
        backgroundImage: `radial-gradient(circle at 90% 10%, ${accent.glow}, transparent 55%)`,
      }}
    >
      {/* Header Card */}
      <div className="flex items-start justify-between gap-2">
        <h3 className="text-sm font-bold text-white leading-snug">
          {cat.kategori}
        </h3>
        <span
          className="text-[11px] font-black px-2.5 py-0.5 rounded-full shrink-0 tabular-nums shadow-sm"
          style={{ backgroundColor: accent.main, color: accent.badgeText }}
        >
          {cat.averageScore.toFixed(2)}
        </span>
      </div>

      {/* Chart Body */}
      <div className="h-[220px] w-full">
        {kind === "horizontal-bar" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={qData}
              layout="vertical"
              margin={{ top: 4, right: 36, left: -8, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.1)"
                horizontal={false}
              />
              <XAxis
                type="number"
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fontSize: 10, fill: "rgba(255,255,255,0.65)" }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                type="category"
                dataKey="name"
                width={76}
                tick={{
                  fontSize: 10.5,
                  fill: "rgba(255,255,255,0.9)",
                  fontWeight: 600,
                }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<DarkGlassTooltip />}
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
              />
              <Bar dataKey="averageScore" radius={[0, 8, 8, 0]} barSize={20}>
                {qData.map((_, i) => (
                  <Cell
                    key={i}
                    fill={
                      i === 1
                        ? GOLD_BRIGHT
                        : i === 2
                          ? PRIMARY_SOFT
                          : PRIMARY_BRIGHT
                    }
                  />
                ))}
                <LabelList
                  dataKey="scoreLabel"
                  position="right"
                  style={{ fontSize: 10.5, fontWeight: 700, fill: "#FFFFFF" }}
                />
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        )}

        {kind === "radar" && (
          <ResponsiveContainer width="100%" height="100%">
            <RadarChart cx="50%" cy="52%" outerRadius="66%" data={qData}>
              <PolarGrid stroke="rgba(255,255,255,0.18)" />
              <PolarAngleAxis
                dataKey="name"
                tick={{
                  fontSize: 10.5,
                  fill: "rgba(255,255,255,0.88)",
                  fontWeight: 600,
                }}
              />
              <PolarRadiusAxis
                angle={30}
                domain={[0, 5]}
                tick={{ fontSize: 8.5, fill: "rgba(255,255,255,0.5)" }}
              />
              <Radar
                name="Skor"
                dataKey="averageScore"
                stroke={accent.main}
                fill={accent.main}
                fillOpacity={0.35}
                strokeWidth={2.5}
                dot={{ r: 3.5, fill: accent.soft }}
              />
              <Tooltip content={<DarkGlassTooltip />} />
            </RadarChart>
          </ResponsiveContainer>
        )}

        {kind === "grouped-bar" && (
          <ResponsiveContainer width="100%" height="100%">
            <BarChart
              data={qData}
              margin={{ top: 8, right: 8, left: -18, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.1)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{
                  fontSize: 10.5,
                  fill: "rgba(255,255,255,0.88)",
                  fontWeight: 600,
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fontSize: 10, fill: "rgba(255,255,255,0.65)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                content={<DarkGlassTooltip />}
                cursor={{ fill: "rgba(255,255,255,0.05)" }}
              />
              <Legend wrapperStyle={{ fontSize: "10px", color: "#fff" }} />
              <Bar
                dataKey="Skor Indikator"
                fill={PRIMARY_BRIGHT}
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
              />
              <Bar
                dataKey="Rata-rata Layanan"
                fill={GOLD_BRIGHT}
                radius={[4, 4, 0, 0]}
                maxBarSize={22}
              />
            </BarChart>
          </ResponsiveContainer>
        )}

        {kind === "gauge" && (
          <div className="relative w-full h-full flex flex-col items-center justify-center">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={gaugeData}
                  cx="50%"
                  cy="68%"
                  startAngle={180}
                  endAngle={0}
                  innerRadius="62%"
                  outerRadius="90%"
                  paddingAngle={2}
                  dataKey="value"
                  stroke="none"
                >
                  <Cell fill={accent.main} />
                  <Cell fill="rgba(255,255,255,0.12)" />
                </Pie>
              </PieChart>
            </ResponsiveContainer>
            <div className="absolute bottom-8 text-center pointer-events-none">
              <p className="text-3xl font-black text-white tabular-nums">
                {cat.averageScore.toFixed(2)}
              </p>
              <p className="text-[10px] font-bold uppercase tracking-wider text-purple-200/75">
                Rata-rata / 5.00
              </p>
            </div>
          </div>
        )}

        {kind === "line" && (
          <ResponsiveContainer width="100%" height="100%">
            <LineChart
              data={qData}
              margin={{ top: 14, right: 16, left: -16, bottom: 4 }}
            >
              <CartesianGrid
                strokeDasharray="3 3"
                stroke="rgba(255,255,255,0.1)"
                vertical={false}
              />
              <XAxis
                dataKey="name"
                tick={{
                  fontSize: 10.5,
                  fill: "rgba(255,255,255,0.88)",
                  fontWeight: 600,
                }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                domain={[0, 5]}
                ticks={[0, 1, 2, 3, 4, 5]}
                tick={{ fontSize: 10, fill: "rgba(255,255,255,0.65)" }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip content={<DarkGlassTooltip />} />
              <Line
                type="monotone"
                dataKey="averageScore"
                stroke={accent.main}
                strokeWidth={3}
                dot={{
                  r: 5,
                  fill: accent.soft,
                  stroke: "#fff",
                  strokeWidth: 2,
                }}
                activeDot={{ r: 7, fill: accent.main }}
              />
            </LineChart>
          </ResponsiveContainer>
        )}
      </div>

      {/* Ringkasan Rata-rata 3 Indikator */}
      {qData.length > 0 && (
        <div className="pt-2.5 border-t border-white/10 space-y-1">
          {qData.map((q, idx) => (
            <div
              key={idx}
              className="flex items-center justify-between gap-2 text-[10.5px]"
            >
              <span className="text-purple-100/75 truncate" title={q.teks}>
                <strong className="text-white">{q.name}:</strong> {q.teks}
              </span>
              <span
                className="font-black shrink-0 tabular-nums"
                style={{ color: idx === 1 ? GOLD_BRIGHT : PRIMARY_SOFT }}
              >
                {q.averageScore.toFixed(2)}
              </span>
            </div>
          ))}
        </div>
      )}
    </motion.div>
  )
}

export const PublicResultsPage: React.FC<PublicResultsPageProps> = ({
  onGoToLogin,
}) => {
  const [activeView, setActiveView] = useState<"kampus" | "dosen">("kampus")
  const [data, setData] = useState<PublicResultsData | null>(null)
  const [isLoading, setIsLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const [lecturerSearch, setLecturerSearch] = useState("")
  const [lecturerProdiFilter, setLecturerProdiFilter] = useState("ALL")

  useEffect(() => {
    async function loadResults() {
      try {
        setIsLoading(true)
        const res = await fetch("/api/public/results")
        if (!res.ok) throw new Error("Gagal memuat hasil grafik survey.")
        const json = (await res.json()) as PublicResultsData
        setData(json)
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : "Terjadi kesalahan saat memuat data.",
        )
      } finally {
        setIsLoading(false)
      }
    }
    loadResults()
  }, [])

  const uniqueProdis = useMemo(() => {
    if (!data) return []
    return Array.from(
      new Set(data.lecturerRatings.map((l) => l.prodiNama).filter(Boolean)),
    )
  }, [data])

  const filteredLecturers = useMemo(() => {
    if (!data) return []
    return data.lecturerRatings.filter((l) => {
      const matchName = l.nama
        .toLowerCase()
        .includes(lecturerSearch.toLowerCase())
      const matchProdi =
        lecturerProdiFilter === "ALL" || l.prodiNama === lecturerProdiFilter
      return matchName && matchProdi
    })
  }, [data, lecturerSearch, lecturerProdiFilter])

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1A0933] via-[#2D1154] to-[#120624] flex items-center justify-center p-6">
        <div className="rounded-2xl bg-white/[0.08] backdrop-blur-2xl border border-white/15 p-6 flex items-center gap-3 text-white">
          <div
            className="w-5 h-5 border-2 border-t-transparent rounded-full animate-spin"
            style={{ borderColor: GOLD_BRIGHT, borderTopColor: "transparent" }}
          />
          <p className="text-xs font-bold">Memuat Rekap Penilaian UISB...</p>
        </div>
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#1A0933] via-[#2D1154] to-[#120624] flex items-center justify-center p-6 text-white">
        <div className="rounded-2xl bg-white/[0.08] backdrop-blur-2xl border border-white/15 p-6 max-w-md text-center space-y-3">
          <p className="text-sm font-bold text-rose-300">
            {error || "Data tidak tersedia."}
          </p>
          {onGoToLogin && (
            <button
              onClick={onGoToLogin}
              className="px-5 py-2 rounded-full text-xs font-black text-[#1E0B3B] cursor-pointer"
              style={{
                background: `linear-gradient(135deg, ${GOLD_BRIGHT}, ${SECONDARY})`,
              }}
            >
              Kembali ke Portal Login
            </button>
          )}
        </div>
      </div>
    )
  }

  const lecturerChartData = filteredLecturers.map((l) => ({
    ...l,
    shortName: l.nama.split("(")[0].trim().slice(0, 22),
    scoreLabel: l.averageScore.toFixed(2),
  }))

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-20 text-white">
      {/* Background Kampus UISB (z-0 agar tidak tertutup body/main) */}
      <div
        className="fixed inset-0 z-0 bg-cover bg-center bg-no-repeat pointer-events-none"
        style={{ backgroundImage: `url('/bg-uisb-campus.jpg')` }}
      />
      <div
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 20% 15%, rgba(128, 58, 179, 0.25) 0%, transparent 50%), linear-gradient(135deg, rgba(21, 7, 41, 0.56) 0%, rgba(35, 12, 68, 0.48) 50%, rgba(18, 5, 36, 0.62) 100%)",
        }}
      />
      <div className="w-full max-w-7xl mx-auto space-y-5 relative z-10">
        {/* ========================================================
            1. TOP HEADER BAR ("Rekap Penilaian UISB" + Swap Pill)
           ======================================================== */}
        <header className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3.5">
            {onGoToLogin && (
              <button
                onClick={onGoToLogin}
                className="p-2 rounded-xl bg-white/[0.08] hover:bg-white/[0.16] border border-white/15 text-purple-100 transition-all cursor-pointer"
                title="Kembali ke Portal Login"
              >
                <ArrowLeft className="w-4 h-4" />
              </button>
            )}
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-white">
                Rekap Penilaian UISB
              </h1>
              <p className="text-xs text-purple-200/75 font-medium mt-0.5">
                {data.period?.nama || "Periode Aktif"} •{" "}
                {data.summary.totalSubmissions} Total Penilaian Masuk
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 self-start sm:self-auto">
            {/* Swap Pill Switcher (Dosen | Kampus) */}
            <div className="inline-flex items-center p-1 rounded-full bg-white/[0.08] backdrop-blur-xl border border-white/15 shadow-lg">
              <button
                type="button"
                onClick={() => setActiveView("dosen")}
                className={`px-5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
                  activeView === "dosen"
                    ? "text-[#1E0B3B] shadow-md"
                    : "text-purple-100/80 hover:text-white"
                }`}
                style={
                  activeView === "dosen"
                    ? {
                        background: `linear-gradient(135deg, ${GOLD_BRIGHT}, ${SECONDARY})`,
                      }
                    : undefined
                }
              >
                Dosen
              </button>
              <button
                type="button"
                onClick={() => setActiveView("kampus")}
                className={`px-5 py-1.5 rounded-full text-xs font-black transition-all cursor-pointer ${
                  activeView === "kampus"
                    ? "text-[#1E0B3B] shadow-md"
                    : "text-purple-100/80 hover:text-white"
                }`}
                style={
                  activeView === "kampus"
                    ? {
                        background: `linear-gradient(135deg, ${GOLD_BRIGHT}, ${SECONDARY})`,
                      }
                    : undefined
                }
              >
                Kampus
              </button>
            </div>
          </div>
        </header>

        {/* ========================================================
            2. HORIZONTAL SCALE LEGEND BANNER (1 - 5)
           ======================================================== */}
        <div className="rounded-2xl bg-[#16072B]/75 backdrop-blur-xl border border-dashed border-white/25 px-4 py-3 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-2.5 shadow-lg">
          {SCALE_LEGEND.map((item) => (
            <div
              key={item.num}
              className="flex items-center gap-2 text-[11px] text-purple-100/90"
            >
              <span
                className="w-5 h-5 rounded-full text-[#1E0B3B] font-black text-[10px] flex items-center justify-center shrink-0"
                style={{
                  background: `linear-gradient(135deg, ${GOLD_BRIGHT}, ${SECONDARY})`,
                }}
              >
                {item.num}
              </span>
              <span className="leading-tight font-medium">{item.label}</span>
            </div>
          ))}
        </div>

        {/* ========================================================
            3A. VIEW KAMPUS: BENTO GRID 10 CARD GRAFIK PER LAYANAN
           ======================================================== */}
        {activeView === "kampus" && (
          <div className="grid grid-cols-1 md:grid-cols-6 lg:grid-cols-12 gap-5 animate-in fade-in duration-200">
            {data.campusByCategory.map((cat, idx) => {
              const bentoSpans = [
                "md:col-span-3 lg:col-span-4", // 0: Ruang Perkuliahan
                "md:col-span-3 lg:col-span-4", // 1: Sarana Pembelajaran
                "md:col-span-6 lg:col-span-4", // 2: Ruang Kerja & Layanan
                "md:col-span-6 lg:col-span-6", // 3: Laboratorium & Perpustakaan (wide)
                "md:col-span-3 lg:col-span-3", // 4: Wi-Fi (compact gauge)
                "md:col-span-3 lg:col-span-3", // 5: Sistem Informasi (compact gauge)
                "md:col-span-3 lg:col-span-4", // 6: Fasilitas Ibadah
                "md:col-span-3 lg:col-span-3", // 7: Sanitasi (compact gauge)
                "md:col-span-6 lg:col-span-5", // 8: Area Parkir & Keamanan
                "md:col-span-6 lg:col-span-12", // 9: Aksesibilitas & Pemeliharaan (full-width line chart)
              ]
              const spanClass = bentoSpans[idx] || "md:col-span-3 lg:col-span-4"
              return (
                <AspectChartCard
                  key={cat.kategori}
                  cat={cat}
                  className={spanClass}
                  accentIndex={idx}
                />
              )
            })}
          </div>
        )}

        {/* ========================================================
            3B. VIEW DOSEN: GRAFIK & PERINGKAT PER DOSEN
           ======================================================== */}
        {activeView === "dosen" && (
          <div className="space-y-5 animate-in fade-in duration-200">
            <div className="rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/15 p-3.5 flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
              <div className="flex items-center gap-2.5 px-3 py-1.5 rounded-full bg-white/[0.08] border border-white/15 flex-1">
                <Search className="w-4 h-4 text-purple-200/70" />
                <input
                  type="text"
                  placeholder="Cari nama dosen..."
                  value={lecturerSearch}
                  onChange={(e) => setLecturerSearch(e.target.value)}
                  className="w-full text-xs bg-transparent focus:outline-none text-white placeholder:text-purple-200/50 font-medium"
                />
              </div>

              <div className="flex flex-wrap items-center gap-1.5">
                {["ALL", ...uniqueProdis].map((prodi) => (
                  <button
                    key={prodi}
                    type="button"
                    onClick={() => setLecturerProdiFilter(prodi)}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-black transition-all cursor-pointer ${
                      lecturerProdiFilter === prodi
                        ? "text-[#1E0B3B] shadow-sm"
                        : "bg-white/[0.08] text-purple-100/80 hover:bg-white/[0.15]"
                    }`}
                    style={
                      lecturerProdiFilter === prodi
                        ? {
                            background: `linear-gradient(135deg, ${GOLD_BRIGHT}, ${SECONDARY})`,
                          }
                        : undefined
                    }
                  >
                    {prodi === "ALL" ? "Semua Prodi" : prodi}
                  </button>
                ))}
              </div>
            </div>

            {/* Chart Perbandingan Masing-Masing Dosen */}
            <div className="rounded-2xl bg-[#16072B]/80 backdrop-blur-2xl border border-white/25 p-5 sm:p-6 shadow-2xl">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-4 pb-3 border-b border-white/10">
                <div>
                  <h2 className="text-sm sm:text-base font-bold text-white">
                    Grafik Penilaian Kinerja Dosen
                  </h2>
                  <p className="text-xs text-purple-200/70">
                    Rata-rata nilai evaluasi mahasiswa (skala 1.00 – 5.00)
                  </p>
                </div>
                <div className="flex items-center gap-3 text-[11px] font-bold">
                  <span className="flex items-center gap-1.5 text-purple-100">
                    <span
                      className="w-3 h-3 rounded-sm inline-block"
                      style={{ backgroundColor: PRIMARY_BRIGHT }}
                    />
                    Dosen Prodi
                  </span>
                  <span className="flex items-center gap-1.5 text-purple-100">
                    <span
                      className="w-3 h-3 rounded-sm inline-block"
                      style={{ backgroundColor: GOLD_BRIGHT }}
                    />
                    Dosen MKU
                  </span>
                </div>
              </div>

              <div className="h-[340px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={lecturerChartData}
                    margin={{ top: 20, right: 16, left: -12, bottom: 32 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      stroke="rgba(255,255,255,0.1)"
                      vertical={false}
                    />
                    <XAxis
                      dataKey="shortName"
                      tick={{
                        fontSize: 10.5,
                        fill: "rgba(255,255,255,0.88)",
                        fontWeight: 600,
                      }}
                      axisLine={false}
                      tickLine={false}
                      interval={0}
                      angle={-12}
                      textAnchor="end"
                    />
                    <YAxis
                      domain={[0, 5]}
                      ticks={[0, 1, 2, 3, 4, 5]}
                      tick={{ fontSize: 10.5, fill: "rgba(255,255,255,0.7)" }}
                      axisLine={false}
                      tickLine={false}
                    />
                    <Tooltip
                      content={<DarkGlassTooltip />}
                      cursor={{ fill: "rgba(255,255,255,0.05)" }}
                    />
                    <Bar
                      dataKey="averageScore"
                      radius={[8, 8, 0, 0]}
                      maxBarSize={54}
                    >
                      {lecturerChartData.map((entry) => (
                        <Cell
                          key={entry.lecturerId}
                          fill={entry.isMku ? GOLD_BRIGHT : PRIMARY_BRIGHT}
                        />
                      ))}
                      <LabelList
                        dataKey="scoreLabel"
                        position="top"
                        style={{
                          fontSize: 11,
                          fontWeight: 800,
                          fill: "#FFFFFF",
                        }}
                      />
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>

            {/* Daftar Kartu Nilai Dosen */}
            {filteredLecturers.length === 0 ? (
              <div className="rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/15 p-8 text-center text-xs text-purple-200/80 font-medium">
                Tidak ada dosen yang cocok dengan pencarian atau filter prodi.
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {filteredLecturers.map((l, idx) => {
                  const pct = Math.min((l.averageScore / 5) * 100, 100)
                  const barColor = l.isMku ? GOLD_BRIGHT : PRIMARY_BRIGHT
                  return (
                    <div
                      key={l.lecturerId}
                      className="rounded-2xl bg-white/[0.06] backdrop-blur-xl border border-white/15 p-4 flex items-center justify-between gap-4"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span
                          className="w-8 h-8 rounded-xl text-[#1E0B3B] font-black text-xs flex items-center justify-center shrink-0 tabular-nums"
                          style={{ backgroundColor: barColor }}
                        >
                          #{idx + 1}
                        </span>
                        <div className="min-w-0">
                          <h4 className="text-xs sm:text-sm font-bold text-white truncate">
                            {l.nama}
                          </h4>
                          <p className="text-[11px] text-purple-200/70">
                            {l.prodiNama} • {l.evaluationCount} mahasiswa
                            penilai
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center gap-2.5 shrink-0">
                        <div className="w-20 h-2 rounded-full bg-white/10 overflow-hidden hidden sm:block">
                          <div
                            className="h-full rounded-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: barColor,
                            }}
                          />
                        </div>
                        <span
                          className="text-xs font-black px-2.5 py-1 rounded-full text-[#1E0B3B] tabular-nums"
                          style={{ backgroundColor: barColor }}
                        >
                          {l.averageScore.toFixed(2)}
                        </span>
                      </div>
                    </div>
                  )
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
