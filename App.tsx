import React, { useState, useEffect, Suspense, lazy } from "react"
import { api, restoreAuthSession } from "./lib/api"
import { Student, StaffUser, FormType } from "./lib/api/types"
import { LoginPage } from "./pages/LoginPage"

const DashboardPage = lazy(() => import("./pages/DashboardPage").then((m) => ({ default: m.DashboardPage })))
const SurveyPage = lazy(() => import("./pages/SurveyPage").then((m) => ({ default: m.SurveyPage })))
const AdminPage = lazy(() => import("./pages/AdminPage").then((m) => ({ default: m.AdminPage })))
const PublicResultsPage = lazy(() => import("./pages/PublicResultsPage").then((m) => ({ default: m.PublicResultsPage })))

type ViewMode = "login" | "dashboard" | "survey" | "admin" | "public"

const PUBLIC_PATHS = ["/grafik", "/Grafik", "/publik", "/hasil"]

export const App: React.FC = () => {
  const [viewMode, setViewMode] = useState<ViewMode>("login")
  const [currentStudent, setCurrentStudent] = useState<Student | null>(null)
  const [currentStaff, setCurrentStaff] = useState<StaffUser | null>(null)
  const [surveyTarget, setSurveyTarget] = useState<{
    formType: FormType
    lecturerId?: string
    lecturerName?: string
  } | null>(null)

  const [isCheckingAuth, setIsCheckingAuth] = useState(true)

  const checkSession = async () => {
    if (PUBLIC_PATHS.includes(window.location.pathname.toLowerCase())) {
      setViewMode("public")
      setIsCheckingAuth(false)
      return
    }
    setIsCheckingAuth(true)
    const user = await restoreAuthSession()
    if (user?.isAdmin) {
      setViewMode("admin")
    } else if (user?.student) {
      setCurrentStudent(user.student)
      setCurrentStaff(null)
      setViewMode("dashboard")
    } else if (user?.staffUser) {
      setCurrentStaff(user.staffUser)
      setCurrentStudent(null)
      setViewMode("dashboard")
    } else {
      setViewMode("login")
    }
    setIsCheckingAuth(false)
  }

  useEffect(() => {
    checkSession()
  }, [])

  const handleLogout = async () => {
    await api.logout()
    setCurrentStudent(null)
    setCurrentStaff(null)
    setSurveyTarget(null)
    setViewMode("login")
  }

  if (isCheckingAuth) {
    return (
      <main className="min-h-screen bg-[#EDE9FE] text-[#1F1235] flex items-center justify-center p-6">
        <div className="glass-card-ref p-6 flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
          <p className="text-xs font-bold text-[#1E1B4B]">Menuju dashboard...</p>
        </div>
      </main>
    )
  }

  return (
    <main className="min-h-screen bg-[#EDE9FE] text-[#1F1235] selection:bg-[#7C3AED] selection:text-white">
      <Suspense
        fallback={
          <div className="min-h-screen flex items-center justify-center p-6">
            <div className="w-6 h-6 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />
          </div>
        }
      >
        {viewMode === "public" && (
        <PublicResultsPage
          onGoToLogin={() => {
            window.history.pushState({}, "", "/")
            checkSession()
          }}
        />
      )}

      {viewMode === "login" && (
        <LoginPage
          onLoginSuccess={checkSession}
          onOpenPublicResults={() => {
            window.history.pushState({}, "", "/grafik")
            setViewMode("public")
          }}
        />
      )}

      {viewMode === "admin" && <AdminPage onLogout={handleLogout} />}

      {viewMode === "dashboard" && (currentStudent || currentStaff) && (
        <DashboardPage
          student={currentStudent ?? undefined}
          staffUser={currentStaff ?? undefined}
          onLogout={handleLogout}
          onOpenSurvey={(target) => {
            setSurveyTarget(target)
            setViewMode("survey")
          }}
        />
      )}

      {viewMode === "survey" && surveyTarget && (
        <SurveyPage
          formType={surveyTarget.formType}
          lecturerId={surveyTarget.lecturerId}
          lecturerName={surveyTarget.lecturerName}
          onBack={() => setViewMode("dashboard")}
          onFinishFlow={(next) => {
            if (next) {
              setSurveyTarget(next)
            } else {
              setViewMode("dashboard")
            }
          }}
        />
      )}
      </Suspense>
    </main>
  )
}

export default App
