import React, { useState, useEffect } from 'react';
import { 
  Building2, 
  Check,
  CheckCircle2, 
  Clock, 
  LogOut, 
  ChevronRight, 
  UserCheck, 
  TrendingUp, 
  FileCheck2 
} from 'lucide-react';
import { api } from '../lib/api';
import { Student, StaffUser, Lecturer, SurveyStatusSummary, FormType } from '../lib/api/types';
import { FormPickerModal } from '../components/FormPickerModal';

interface DashboardPageProps {
  student?: Student;
  staffUser?: StaffUser;
  onLogout: () => void;
  onOpenSurvey: (target: { formType: FormType; lecturerId?: string; lecturerName?: string }) => void;
}

export const DashboardPage: React.FC<DashboardPageProps> = ({
  student,
  staffUser,
  onLogout,
  onOpenSurvey,
}) => {
  const [status, setStatus] = useState<SurveyStatusSummary | null>(null);
  const [lecturers, setLecturers] = useState<{ lecturer: Lecturer; completed: boolean }[]>([]);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    async function refresh() {
      const userId = student?.id || staffUser?.id || '';
      const [s, lList] = await Promise.all([
        api.getSurveyStatus(userId),
        student ? api.getLecturersForStudent(student.id) : Promise.resolve([]),
      ]);
      setStatus(s);
      setLecturers(lList);

      // Munculkan popup hanya sekali saat pertama kali login jika belum selesai
      const hasShown = sessionStorage.getItem('uisb_initial_modal_shown');
      if (!s.allCompleted && !hasShown && student) {
        setIsModalOpen(true);
        sessionStorage.setItem('uisb_initial_modal_shown', 'true');
      }
    }
    refresh();
  }, [student?.id, staffUser?.id]);

  if (!status) {
    return (
      <div className="min-h-screen flex items-center justify-center p-6">
        <div className="glass-card-ref p-6 flex items-center gap-3">
          <div className="w-5 h-5 border-2 border-[#7C3AED] border-t-transparent rounded-full animate-spin" />

        </div>
      </div>
    );
  }

  const handleStartKampus = () => {
    setIsModalOpen(false);
    onOpenSurvey({ formType: 'kampus' });
  };

  const handleStartDosen = () => {
    setIsModalOpen(false);
    // Cari dosen pertama yang belum dinilai
    const nextL = lecturers.find((l) => !l.completed);
    if (nextL) {
      onOpenSurvey({
        formType: 'dosen',
        lecturerId: nextL.lecturer.id,
        lecturerName: nextL.lecturer.nama,
      });
    }
  };

  // Completion calculation
  const totalTasks = 1 + status.totalLecturers;
  const completedTasks = (status.kampusCompleted ? 1 : 0) + status.completedLecturers;
  const progressPercent = totalTasks > 0 ? Math.round((completedTasks / totalTasks) * 100) : 0;

  return (
    <div className="min-h-screen w-full relative overflow-x-hidden p-3 sm:p-5 lg:p-8">
      {/* Background Architectural Blur Silhouette */}
      <div 
        className="fixed inset-0 pointer-events-none -z-20 opacity-35 bg-cover bg-center mix-blend-overlay filter blur-sm"
        style={{
          backgroundImage: `radial-gradient(circle at 75% 25%, rgba(124, 58, 237, 0.28), transparent 50%), radial-gradient(circle at 10% 70%, rgba(192, 132, 252, 0.35), transparent 60%)`
        }}
      />

      {/* Decorative Floating Glowing Glass Spheres */}
      <div className="fixed -top-16 -left-16 w-80 h-80 rounded-full bg-gradient-to-br from-white/70 to-purple-300/30 blur-2xl pointer-events-none -z-10 shadow-2xl" />
      <div className="fixed bottom-0 -right-16 w-96 h-96 rounded-full bg-gradient-to-tl from-purple-400/30 to-white/40 blur-3xl pointer-events-none -z-10" />

      <div className="w-full max-w-5xl mx-auto space-y-6">
        {/* ========================================================
            1. TOP NAVBAR / HEADER PANEL (MATCHING ADMIN GLASS)
           ======================================================== */}
        <header className="glass-panel-ref p-4 sm:p-5 flex items-center justify-between">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl flex items-center justify-center bg-gradient-to-br from-white/75 to-white/45 backdrop-blur-2xl p-1.5 shadow-md shadow-purple-900/10 border border-white/90 outline outline-1 outline-white/60 -outline-offset-1 shrink-0">
              <img 
                src="/logo-uisb.png" 
                alt="Logo UISB" 
                className="w-full h-full object-contain drop-shadow-[0_2px_4px_rgba(124,58,237,0.12)]"
              />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base sm:text-lg font-black text-[#1E1B4B] tracking-tight">
                  {student ? student.nama : staffUser?.name}
                </h1>
                <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 text-amber-900 border border-amber-300/90 shadow-2xs">
                  {student ? 'MAHASISWA' : staffUser?.role === 'dosen' ? 'DOSEN' : 'TENDIK'}
                </span>
              </div>
              <p className="text-xs text-[#524479] mt-0.5 font-medium">
                {student ? (
                  <>
                    NIM: <span className="font-bold text-[#1E1B4B]">{student.nim}</span> • Program Studi <span className="font-bold text-[#1E1B4B]">{student.prodiNama}</span>
                  </>
                ) : (
                  <>
                    Username: <span className="font-bold text-[#1E1B4B]">{staffUser?.username}</span> • Evaluasi Layanan Kampus UISB
                  </>
                )}
              </p>
            </div>
          </div>

          <button
            onClick={onLogout}
            className="nav-pill-inactive px-4 py-2 text-xs font-bold flex items-center gap-1.5 shrink-0 hover:text-rose-600 transition-all cursor-pointer"
            title="Keluar dari sesi portal"
          >
            <LogOut className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Keluar</span>
          </button>
        </header>

        {/* ========================================================
            2. STATISTICS CARDS
           ======================================================== */}
        <section className={`grid grid-cols-2 ${student ? 'lg:grid-cols-4' : 'lg:grid-cols-3'} gap-4`}>
          {/* Card 1: Status Kuesioner */}
          <div className="glass-card-ref p-5 flex flex-col justify-between h-36">
            <div className="flex items-center gap-2">
              <div className={`p-1.5 rounded-lg ${status.allCompleted ? 'bg-emerald-100 text-emerald-700' : 'bg-amber-100 text-amber-700'}`}>
                {status.allCompleted ? <CheckCircle2 className="w-4 h-4" /> : <Clock className="w-4 h-4" />}
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#433878]">STATUS KUESIONER</span>
            </div>
            <div>
              <p className="text-xl sm:text-2xl font-black text-[#1E1B4B]">
                {status.allCompleted ? 'Tuntas' : 'Belum Lengkap'}
              </p>
              <p className="text-[11px] text-[#524479] font-semibold mt-1">
                {status.allCompleted ? 'Semua form terisi' : 'Harap lengkapi semua form'}
              </p>
            </div>
          </div>

          {/* Card 2: Survey Kampus */}
          <div className="glass-card-ref p-5 flex flex-col justify-between h-36">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-purple-100 text-[#7C3AED]">
                <Building2 className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#433878]">SURVEY KAMPUS</span>
            </div>
            <div>
              <div className="flex items-center gap-2">
                <span className={`text-xl sm:text-2xl font-black ${status.kampusCompleted ? 'text-emerald-600' : 'text-amber-600'}`}>
                  {status.kampusCompleted ? '1 / 1' : '0 / 1'}
                </span>
                <span className={`text-[10px] font-bold px-2 py-0.5 rounded-full ${
                  status.kampusCompleted ? 'badge-selesai' : 'badge-belum'
                }`}>
                  {status.kampusCompleted ? 'Selesai' : 'Belum'}
                </span>
              </div>
              <p className="text-[11px] text-[#524479] font-semibold mt-1">
                Sarana & Layanan UISB
              </p>
            </div>
          </div>

          {/* Card 3: Evaluasi Dosen (Khusus Mahasiswa) */}
          {student && (
            <div className="glass-card-ref p-5 flex flex-col justify-between h-36">
              <div className="flex items-center gap-2">
                <div className="p-1.5 rounded-lg bg-blue-100 text-blue-700">
                  <UserCheck className="w-4 h-4" />
                </div>
                <span className="text-[10px] font-black uppercase tracking-wider text-[#433878]">EVALUASI DOSEN</span>
              </div>
              <div>
                <p className="text-xl sm:text-2xl font-black text-[#1E1B4B]">
                  {status.completedLecturers} <span className="text-xs text-[#7C6FA6] font-bold">/ {status.totalLecturers} Dosen</span>
                </p>
                <p className="text-[11px] text-purple-700 font-semibold mt-1 flex items-center gap-0.5">
                  <TrendingUp className="w-3 h-3" /> {status.totalLecturers - status.completedLecturers} dosen tersisa
                </p>
              </div>
            </div>
          )}

          {/* Card 4: Persentase Tuntas */}
          <div className="glass-card-ref p-5 flex flex-col justify-between h-36">
            <div className="flex items-center gap-2">
              <div className="p-1.5 rounded-lg bg-emerald-100 text-emerald-700">
                <FileCheck2 className="w-4 h-4" />
              </div>
              <span className="text-[10px] font-black uppercase tracking-wider text-[#433878]">PROGRESS TOTAL</span>
            </div>
            <div>
              <div className="flex items-baseline justify-between mb-1.5">
                <span className="text-xl sm:text-2xl font-black text-[#1E1B4B]">{progressPercent}%</span>
                <span className="text-[10px] font-bold text-[#524479]">{completedTasks}/{totalTasks} Form</span>
              </div>
              <div className="w-full bg-purple-200/50 rounded-full h-2 overflow-hidden border border-white/60">
                <div 
                  className="bg-gradient-to-r from-[#8B5CF6] to-[#6D28D9] h-full rounded-full transition-all duration-500 shadow-xs"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>
          </div>
        </section>

        {/* ========================================================
            3. LIST SECTIONS (CAMPUS + LECTURERS SURVEYS)
           ======================================================== */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-6 items-start">
          {/* Section 1: Survey Sarana Kampus */}
          <section className={`${student ? 'md:col-span-5' : 'md:col-span-12'} space-y-3`}>
            <div className="flex items-center gap-2 px-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#7C6FA6]">
                1. KUESIONER KAMPUS
              </span>
            </div>

            <div 
              onClick={() => !status.kampusCompleted && handleStartKampus()}
              className={`glass-panel-ref p-5 flex flex-col justify-between gap-4 transition-all ${
                status.kampusCompleted ? 'opacity-75' : 'hover:-translate-y-1 cursor-pointer hover:shadow-xl shadow-purple-900/10'
              }`}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-purple-100 text-[#7C3AED] shadow-2xs shrink-0">
                    <Building2 className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className="text-xs font-black text-[#1E1B4B]">Sarana & Layanan UISB</h3>
                    <p className="text-[11px] text-[#524479] mt-0.5">Ruang kuliah, lab, Wi-Fi, perpustakaan, & staf</p>
                  </div>
                </div>

                {status.kampusCompleted ? (
                  <div 
                    className="w-8 h-8 rounded-full bg-emerald-100/90 border border-emerald-300/80 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs"
                    title="Sudah selesai"
                  >
                    <Check className="w-4 h-4 stroke-[3]" />
                  </div>
                ) : (
                  <span className="badge-belum shrink-0">
                    Belum
                  </span>
                )}
              </div>

              {!status.kampusCompleted && (
                <button className="nav-pill-active w-full py-2.5 text-xs font-black flex items-center justify-center gap-1.5 shadow-md shadow-purple-600/25 cursor-pointer">
                  <span>Mulai Isi Kuesioner Kampus</span>
                  <ChevronRight className="w-4 h-4" />
                </button>
              )}
            </div>
          </section>

          {/* Section 2: Survey Dosen Pengampu (Khusus Mahasiswa) */}
          {student && (
          <section className="md:col-span-7 space-y-3">
            <div className="flex items-center justify-between px-1">
              <span className="text-[10px] font-black uppercase tracking-wider text-[#7C6FA6]">
                2. EVALUASI DOSEN ({status.completedLecturers}/{status.totalLecturers} SELESAI)
              </span>
            </div>

            <div className="glass-panel-ref p-4 space-y-2.5 max-h-[500px] overflow-y-auto">
              {lecturers.map(({ lecturer, completed }) => (
                <div
                  key={lecturer.id}
                  onClick={() => {
                    if (!completed) {
                      onOpenSurvey({
                        formType: 'dosen',
                        lecturerId: lecturer.id,
                        lecturerName: lecturer.nama,
                      });
                    }
                  }}
                  className={`p-3.5 rounded-2xl border transition-all flex items-center justify-between gap-3 ${
                    completed
                      ? 'bg-white/40 border-white/50 opacity-70'
                      : 'bg-white/65 hover:bg-white/85 border-white/80 shadow-2xs hover:shadow-md hover:border-purple-300/80 cursor-pointer hover:-translate-y-0.5'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <div className={`w-9 h-9 rounded-xl flex items-center justify-center shrink-0 ${
                      completed ? 'bg-emerald-100 text-emerald-700' : 'bg-purple-100 text-[#7C3AED]'
                    }`}>
                      <UserCheck className="w-4 h-4" />
                    </div>
                    <div className="min-w-0">
                      <h4 className="text-xs font-black text-[#1E1B4B] truncate">{lecturer.nama}</h4>
                      <p className="text-[10px] text-[#524479] truncate mt-0.5 font-medium">
                        {lecturer.isMku ? 'Mata Kuliah Umum (MKU)' : `Dosen Prodi ${student?.prodiNama || ''}`}
                      </p>
                    </div>
                  </div>

                  <div className="shrink-0">
                    {completed ? (
                      <div 
                        className="w-8 h-8 rounded-full bg-emerald-100/90 border border-emerald-300/80 text-emerald-600 flex items-center justify-center shadow-xs"
                        title="Sudah dinilai"
                      >
                        <Check className="w-4 h-4 stroke-[3]" />
                      </div>
                    ) : (
                      <button className="nav-pill-active px-3 py-1.5 text-[11px] font-black flex items-center gap-1 shadow-sm shadow-purple-600/20 cursor-pointer">
                        <span>Nilai</span>
                        <ChevronRight className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </section>
          )}
        </div>
      </div>

      {/* Form Picker Modal */}
      <FormPickerModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        status={status}
        onSelectKampus={handleStartKampus}
        onSelectDosen={handleStartDosen}
      />
    </div>
  );
};
