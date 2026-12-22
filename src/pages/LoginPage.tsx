import React, { useState } from "react"
import {
  LogIn,
  UserCheck,
  KeyRound,
  AlertCircle,
  Eye,
  EyeOff,
  BarChart3,
} from "lucide-react"
import { api } from "../lib/api"

interface LoginPageProps {
  onLoginSuccess: () => void
  onOpenPublicResults?: () => void
}

export const LoginPage: React.FC<LoginPageProps> = ({
  onLoginSuccess,
  onOpenPublicResults,
}) => {
  const [nim, setNim] = useState("")
  const [password, setPassword] = useState("")
  const [error, setError] = useState<string | null>(null)
  const [isLoading, setIsLoading] = useState(false)
  const [showPassword, setShowPassword] = useState(false)

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    if (!nim) {
      setError('Harap masukkan NIM atau ketik "admin"')
      return
    }
    setError(null)
    setIsLoading(true)

    try {
      const res = await api.login(nim, password)
      if (res.error) {
        setError(res.error)
      } else {
        onLoginSuccess()
      }
    } finally {
      setIsLoading(false)
    }
  }

  return (
    <div className="min-h-screen w-full flex items-center justify-center p-4 relative overflow-x-hidden">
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

      {/* Main Glassmorphic Login Card */}
      <div className="glass-panel-ref w-full max-w-md p-7 sm:p-9 relative border border-white/90 shadow-2xl backdrop-blur-2xl">
        {/* Header Logo & Title */}
        <div className="text-center mb-6">
          <div className="w-24 h-24 mx-auto rounded-3xl bg-gradient-to-br from-white/75 to-white/45 backdrop-blur-2xl p-2.5 shadow-lg shadow-purple-900/10 border border-white/90 outline outline-1 outline-white/60 -outline-offset-1 flex items-center justify-center mb-3.5 relative overflow-hidden group">
            <div className="absolute inset-0 bg-gradient-to-tr from-transparent via-white/40 to-transparent pointer-events-none -translate-x-full group-hover:translate-x-full transition-transform duration-1000" />
            <img
              src="/logo-uisb.png"
              alt="Logo Universitas Islam Sumatera Barat"
              className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(124,58,237,0.12)] relative z-10"
            />
          </div>

          <span className="text-[10px] font-black uppercase tracking-wider px-3 py-1 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 text-amber-900 border border-amber-300/90 shadow-2xs">
            UISB PORTAL KUESIONER
          </span>

          <h1 className="text-xl sm:text-2xl font-black text-[#1E1B4B] mt-2 tracking-tight">
            Sistem Evaluasi Fasilitas Kampus & Penilaian Dosen
          </h1>
        </div>

        {/* Error Alert Box */}
        {error && (
          <div className="p-3.5 rounded-2xl mb-5 bg-rose-100/90 border border-rose-300 text-rose-800 text-xs font-bold flex items-center gap-2.5 shadow-sm animate-in fade-in">
            <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
            <span>{error}</span>
          </div>
        )}

        {/* Login Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-black text-[#433878] mb-1.5 uppercase tracking-wider">
              NIM / NIP
            </label>
            <div className="relative">
              <UserCheck className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#7C6FA6]" />
              <input
                type="text"
                value={nim}
                onChange={(e) => setNim(e.target.value)}
                placeholder="Masukkan NIM atau ketik admin"
                className="pill-input w-full pl-10 pr-4 py-3 text-xs text-[#1E1B4B] placeholder:text-[#8C7DAE] font-medium"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-black text-[#433878] mb-1.5 uppercase tracking-wider">
              Password
            </label>
            <div className="relative">
              <KeyRound className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#9073D4]" />
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Masukkan password akun"
                className="pill-input w-full pl-10 pr-10 py-3 text-xs text-[#1E1B4B] placeholder:text-[#8C7DAE] font-medium"
              />
              <button
                type="button"
                onClick={() => setShowPassword((prev) => !prev)}
                className="absolute right-3.5 top-1/2 -translate-y-1/2 text-[#9073D4] hover:text-[#7C3AED] transition-colors cursor-pointer"
                title={showPassword ? "Sembunyikan password" : "Lihat password"}
                aria-label={
                  showPassword ? "Sembunyikan password" : "Lihat password"
                }
              >
                {showPassword ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="nav-pill-active w-full py-3.5 mt-2 text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-purple-600/35 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed hover:brightness-105 transition-all"
          >
            {isLoading ? (
              <span>Memverifikasi Akun...</span>
            ) : (
              <>
                <LogIn className="w-4 h-4" />
                <span>Masuk ke Portal</span>
                
              </>
            )}
          </button>
        </form>

        {onOpenPublicResults && (
          <div className="mt-6 pt-4 border-t border-white/60">
            <button
              type="button"
              onClick={onOpenPublicResults}
              className="w-full mt-3 py-2.5 px-4 rounded-2xl bg-white/60 hover:bg-white/90 border border-[#803AB3]/25 text-xs font-black text-[#803AB3] flex items-center justify-center gap-2 transition-all cursor-pointer shadow-2xs"
            >
              <BarChart3 className="w-4 h-4 text-[#BE900B]" />
              <span>Lihat Grafik Hasil Survey</span>
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
