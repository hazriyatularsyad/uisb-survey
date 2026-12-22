import React from 'react';
import { X, Building2, UserCheck, Check, ChevronRight } from 'lucide-react';
import { SurveyStatusSummary } from '../lib/api/types';

interface FormPickerModalProps {
  isOpen: boolean;
  onClose: () => void;
  status: SurveyStatusSummary;
  onSelectKampus: () => void;
  onSelectDosen: () => void;
}

export const FormPickerModal: React.FC<FormPickerModalProps> = ({
  isOpen,
  onClose,
  status,
  onSelectKampus,
  onSelectDosen,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-purple-950/25 backdrop-blur-md">
      <div className="glass-panel-ref w-full max-w-md p-6 relative animate-in fade-in zoom-in-95 duration-200 border border-white/90 shadow-2xl">
        <button
          onClick={onClose}
          className="p-2 rounded-xl text-[#524479] hover:text-[#7C3AED] hover:bg-white/60 transition-all absolute top-5 right-5 cursor-pointer border border-white/40"
          aria-label="Tutup popup"
        >
          <X className="w-4 h-4" />
        </button>

        <div className="mb-6">
          <span className="text-[10px] font-black uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-gradient-to-r from-amber-200 to-amber-300 text-amber-900 border border-amber-300/90 shadow-2xs">
            Form Wajib Mahasiswa
          </span>
          <h2 className="text-lg font-black text-[#1E1B4B] mt-2">Pilih Form Survey</h2>
          <p className="text-xs text-[#524479] mt-0.5 font-medium">
            Silakan pilih kuesioner yang ingin Anda isi terlebih dahulu.
          </p>
        </div>

        <div className="space-y-3.5">
          {/* Survey Kampus Card */}
          <button
            onClick={onSelectKampus}
            disabled={status.kampusCompleted}
            className={`w-full p-4 rounded-2xl flex items-center justify-between text-left transition-all border ${
              status.kampusCompleted
                ? 'bg-white/40 border-white/50 opacity-70 cursor-not-allowed'
                : 'bg-white/70 hover:bg-white/90 border-white/90 shadow-sm hover:shadow-lg hover:border-purple-300 cursor-pointer hover:-translate-y-0.5'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-purple-100 text-[#7C3AED] shadow-2xs shrink-0">
                <Building2 className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-xs text-[#1E1B4B]">Survey Sarana & Layanan UISB</h3>
                <p className="text-[11px] text-[#524479] mt-0.5">AC, Wi-Fi, lab, perpustakaan, & staf</p>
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
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#7C3AED] flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" />
              </div>
            )}
          </button>

          {/* Survey Dosen Card */}
          <button
            onClick={onSelectDosen}
            disabled={status.completedLecturers >= status.totalLecturers && status.totalLecturers > 0}
            className={`w-full p-4 rounded-2xl flex items-center justify-between text-left transition-all border ${
              status.completedLecturers >= status.totalLecturers && status.totalLecturers > 0
                ? 'bg-white/40 border-white/50 opacity-70 cursor-not-allowed'
                : 'bg-white/70 hover:bg-white/90 border-white/90 shadow-sm hover:shadow-lg hover:border-purple-300 cursor-pointer hover:-translate-y-0.5'
            }`}
          >
            <div className="flex items-center gap-3.5">
              <div className="w-10 h-10 rounded-xl flex items-center justify-center bg-blue-100 text-[#3B82F6] shadow-2xs shrink-0">
                <UserCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="font-black text-xs text-[#1E1B4B]">Survey Evaluasi Dosen Pengampu</h3>
                <p className="text-[11px] text-[#524479] mt-0.5">
                  Progres: {status.completedLecturers} dari {status.totalLecturers} dosen dinilai
                </p>
              </div>
            </div>

            {status.completedLecturers >= status.totalLecturers && status.totalLecturers > 0 ? (
              <div 
                className="w-8 h-8 rounded-full bg-emerald-100/90 border border-emerald-300/80 text-emerald-600 flex items-center justify-center shrink-0 shadow-xs"
                title="Semua dosen sudah dinilai"
              >
                <Check className="w-4 h-4 stroke-[3]" />
              </div>
            ) : (
              <div className="w-8 h-8 rounded-xl bg-purple-100 text-[#7C3AED] flex items-center justify-center shrink-0">
                <ChevronRight className="w-4 h-4" />
              </div>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
