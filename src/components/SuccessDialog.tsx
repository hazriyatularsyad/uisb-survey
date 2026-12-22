import React from 'react';
import { CheckCircle2, ArrowRight, Home, Sparkles } from 'lucide-react';

interface SuccessDialogProps {
  isOpen: boolean;
  title?: string;
  message?: string;
  hasNextSurvey: boolean;
  nextSurveyLabel?: string;
  onContinue: () => void;
  onLater: () => void;
}

export const SuccessDialog: React.FC<SuccessDialogProps> = ({
  isOpen,
  title = 'Kuesioner Berhasil Dikirim!',
  message = 'Terima kasih atas kontribusi Anda dalam memberikan evaluasi yang jujur dan objektif.',
  hasNextSurvey,
  nextSurveyLabel = 'Isi Form Berikutnya',
  onContinue,
  onLater,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-purple-950/25 backdrop-blur-md animate-in fade-in duration-200">
      <div className="glass-panel-ref w-full max-w-sm p-6 sm:p-7 text-center border border-white/90 shadow-2xl relative">
        <div className="w-16 h-16 mx-auto rounded-2xl flex items-center justify-center bg-emerald-100 text-emerald-600 mb-4 shadow-md shadow-emerald-600/20 ring-1 ring-emerald-300">
          <CheckCircle2 className="w-9 h-9" />
        </div>

        <h3 className="text-base sm:text-lg font-black text-[#1E1B4B]">{title}</h3>
        <p className="text-xs text-[#524479] mt-1.5 leading-relaxed font-medium">{message}</p>

        {hasNextSurvey ? (
          <div className="mt-6 space-y-3">
            <div className="p-3 rounded-xl bg-purple-100/70 text-[#5B21B6] text-xs font-bold flex items-center justify-center gap-1.5">
              <Sparkles className="w-4 h-4 text-purple-600" />
              <span>Masih ada form yang belum diisi</span>
            </div>
            <button
              onClick={onContinue}
              className="nav-pill-active w-full py-3 px-4 text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 cursor-pointer"
            >
              <span>{nextSurveyLabel}</span>
              <ArrowRight className="w-4 h-4" />
            </button>
            <button
              onClick={onLater}
              className="nav-pill-inactive w-full py-2.5 px-4 text-xs font-bold flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Home className="w-3.5 h-3.5" />
              <span>Nanti, Kembali ke Dashboard</span>
            </button>
          </div>
        ) : (
          <div className="mt-6">
            <button
              onClick={onLater}
              className="nav-pill-active w-full py-3 px-4 text-xs font-black flex items-center justify-center gap-2 shadow-lg shadow-purple-600/30 cursor-pointer"
            >
              <Home className="w-4 h-4" />
              <span>Kembali ke Dashboard</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
