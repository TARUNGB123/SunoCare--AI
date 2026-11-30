import { ArrowLeft, Volume2 } from 'lucide-react';
import type { LanguageCode } from '../types/consultation';
import { SUPPORTED_LANGUAGES } from '../utils/i18n';

interface LanguageSelectorProps {
  selectedLanguage: LanguageCode;
  onSelectLanguage: (lang: LanguageCode) => void;
  onBack: () => void;
}

export function LanguageSelector({
  selectedLanguage,
  onSelectLanguage,
  onBack,
}: LanguageSelectorProps) {
  return (
    <section className="max-w-4xl mx-auto space-y-8">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-2 px-4 py-2.5 min-h-[44px] rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-[#0F2942] text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0"
        >
          <ArrowLeft className="w-4 h-4" aria-hidden="true" />
          <span>Back</span>
        </button>
        <span className="text-sm font-medium text-slate-600">Step 1 · Language Selection</span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-10 space-y-8">
        <div className="text-center space-y-2">
          <h1 className="text-2xl sm:text-3xl font-bold text-[#0F2942] text-balance">
            Choose Your Language · ಭಾಷೆಯನ್ನು ಆಯ್ಕೆಮಾಡಿ · भाषा चुनें
          </h1>
          <p className="text-base sm:text-lg text-slate-600">
            Select the language you are most comfortable speaking. Mixed regional speech is
            supported.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {SUPPORTED_LANGUAGES.map((lang) => {
            const isSelected = selectedLanguage === lang.code;
            return (
              <button
                key={lang.code}
                type="button"
                onClick={() => onSelectLanguage(lang.code)}
                className={`group p-7 sm:p-8 rounded-2xl border-2 text-left transition-all flex flex-col justify-between min-h-[180px] cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#0F2942] ${
                  isSelected
                    ? 'border-[#EA580C] bg-orange-50/40 shadow-sm'
                    : 'border-slate-200 bg-white hover:border-[#0F2942] hover:bg-slate-50'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <span className="text-4xl font-bold text-[#0F2942] leading-tight">
                    {lang.nativeLabel}
                  </span>
                  <Volume2
                    className="w-5 h-5 text-slate-400 group-hover:text-[#EA580C] shrink-0"
                    aria-hidden="true"
                  />
                </div>

                <div className="space-y-1 pt-6">
                  <div className="text-xl font-bold text-[#0F2942]">{lang.englishLabel}</div>
                  <div className="text-sm text-slate-600 font-mono">{lang.speechLocale}</div>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
