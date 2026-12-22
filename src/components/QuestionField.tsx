import React from 'react';
import { Question } from '../lib/api/types';

// command: add-unanswered-alert-to-question-field
interface QuestionFieldProps {
  question: Question;
  index: number;
  value?: number | string;
  onChange: (val: number | string) => void;
  hasError?: boolean;
  showNumber?: boolean;
}

// command: compact-number-only-scale-buttons
const SCALE_VALUES = [1, 2, 3, 4, 5];

export const QuestionField: React.FC<QuestionFieldProps> = ({
  question,
  index,
  value,
  onChange,
  hasError = false,
  showNumber = true,
}) => {
  return (
    <fieldset
      id={`question-${question.id}`}
      className={`glass-panel-ref p-5 sm:p-6 mb-4 transition-all duration-300 relative ${
        hasError 
          ? 'ring-2 ring-rose-500/80 !bg-rose-50/40 shadow-rose-500/10' 
          : 'hover:shadow-lg shadow-purple-900/5'
      }`}
    >
      <legend className="sr-only">{question.teks}</legend>
      <div className="flex items-start gap-3.5 mb-4">
        {showNumber && (
          <span
            className={`w-8 h-8 rounded-xl flex items-center justify-center text-xs font-black shrink-0 transition-all shadow-xs ${
              hasError
                ? 'bg-rose-100 text-rose-600 ring-2 ring-rose-400 animate-pulse border border-rose-300'
                : 'bg-white/80 text-[#7C3AED] border border-white/90 ring-1 ring-purple-200/50'
            }`}
          >
            {index + 1}
          </span>
        )}
        <div className="flex-1">
          <p className="text-sm font-bold text-[#1E1B4B] leading-relaxed">
            {question.teks}
            {question.wajib && <span className="text-rose-500 ml-1 font-black">*</span>}
          </p>
          {hasError && (
            <p className="text-[11px] font-bold text-rose-600 mt-1 flex items-center gap-1">
              ⚠️ Butir pertanyaan ini wajib diisi sebelum mengirim form kuesioner
            </p>
          )}
        </div>
      </div>

      {question.tipe === 'skala' ? (
        <div className="pt-2">
          <div 
            role="radiogroup" 
            aria-label={question.teks}
            aria-required={question.wajib}
            className="grid grid-cols-5 gap-2 sm:gap-3"
          >
            {SCALE_VALUES.map((rating) => {
              const isSelected = value === rating;
              return (
                <button
                  key={rating}
                  type="button"
                  role="radio"
                  aria-checked={isSelected}
                  aria-label={`Skala ${rating}`}
                  onClick={() => onChange(rating)}
                  className={`py-3.5 rounded-2xl text-sm font-black flex items-center justify-center transition-all cursor-pointer focus-visible:ring-2 focus-visible:ring-[#7C3AED] focus:outline-none ${
                    isSelected
                      ? 'nav-pill-active shadow-lg shadow-purple-600/40 ring-2 ring-white/90 scale-[1.02]'
                      : 'nav-pill-inactive hover:bg-white/90 hover:scale-[1.01]'
                  }`}
                >
                  {rating}
                </button>
              );
            })}
          </div>
        </div>
      ) : (
        <div className="pt-2">
          <label htmlFor={`q-text-${question.id}`} className="sr-only">
            {question.teks}
          </label>
          <textarea
            id={`q-text-${question.id}`}
            rows={3}
            value={(value as string) || ''}
            onChange={(e) => onChange(e.target.value)}
            placeholder="Tuliskan saran, masukan, atau uraian objektif Anda di sini..."
            className="w-full rounded-2xl p-4 text-xs font-medium text-[#1E1B4B] placeholder:text-[#8C7DAE] focus:outline-none focus:ring-2 focus:ring-[#7C3AED]/60 bg-white/60 border border-white/80 shadow-inner resize-none transition-all"
          />
        </div>
      )}
    </fieldset>
  );
};
