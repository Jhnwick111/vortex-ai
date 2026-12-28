import React from 'react';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { isRtlLanguage, I18N } from '../lib/i18n';
import type { VortexLanguage } from '../types/vortex';

interface SplashScreenProps {
  language: VortexLanguage;
  onEnter: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({ language, onEnter }) => {
  const t = I18N[language];
  const rtl = isRtlLanguage(language);
  const ArrowIcon = rtl ? ArrowLeft : ArrowRight;

  return (
    <div className="relative min-h-screen w-full overflow-hidden bg-[#06070A] text-[#F3EFE6] flex flex-col items-center justify-center px-6">
      <img
        src="/src/assets/images/vortex_obsidian_bg_1798488071099.jpg"
        alt="VORTEX obsidian background"
        referrerPolicy="no-referrer"
        className="absolute inset-0 w-full h-full object-cover opacity-55"
      />
      <div className="absolute inset-0 bg-gradient-to-b from-[#06070A]/80 via-[#06070A]/65 to-[#06070A]/95" />

      <div className="relative z-10 flex flex-col items-center text-center max-w-lg animate-vortex-fade-up">
        <div className="relative w-44 h-44 sm:w-52 sm:h-52 mb-8 flex items-center justify-center">
          <div className="absolute inset-0 rounded-full bg-[#D4AF37]/25 blur-3xl animate-vortex-breathe" />
          <svg
            viewBox="0 0 220 220"
            className="absolute inset-0 w-full h-full animate-vortex-spin"
            aria-hidden="true"
          >
            <circle
              cx="110"
              cy="110"
              r="102"
              fill="none"
              stroke="#D4AF37"
              strokeOpacity="0.4"
              strokeWidth="1"
              strokeDasharray="90 36"
            />
          </svg>
          <div className="w-36 h-36 sm:w-40 sm:h-40 rounded-full overflow-hidden border border-[#D4AF37]/50 shadow-2xl shadow-black">
            <img
              src="/src/assets/images/vortex_orb_core_1798488071425.jpg"
              alt="VORTEX emblem"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
        </div>

        <h1 className="font-display text-5xl sm:text-6xl font-bold tracking-[0.22em] vortex-gold-text mb-4">
          VORTEX
        </h1>
        <p className="text-base sm:text-lg text-[#D7CEBB] tracking-wide mb-3">
          {t.brandTagline}
        </p>
        <p className="text-sm text-[#9E9686] max-w-md mb-10 leading-relaxed">
          {t.greeting}
        </p>

        <button
          type="button"
          onClick={onEnter}
          className="group min-h-[48px] px-8 py-3 rounded-xl bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#E7C86B] text-[#06070A] font-semibold text-sm tracking-wide inline-flex items-center gap-3 hover:brightness-110 active:scale-[0.98] transition-all cursor-pointer shadow-lg shadow-[#D4AF37]/20"
        >
          <span>{t.actions.enter}</span>
          <ArrowIcon className="w-4 h-4 transition-transform group-hover:translate-x-0.5" />
        </button>
      </div>
    </div>
  );
};
