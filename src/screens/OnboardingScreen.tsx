import React, { useState } from 'react';
import { Check, Moon, Shield, Sun } from 'lucide-react';
import { I18N, LANGUAGE_META } from '../lib/i18n';
import type { VortexLanguage, VortexSettings, VortexTheme } from '../types/vortex';

interface OnboardingScreenProps {
  settings: VortexSettings;
  onUpdateSettings: (patch: Partial<VortexSettings>) => void;
  onComplete: () => void;
}

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({
  settings,
  onUpdateSettings,
  onComplete,
}) => {
  const [step, setStep] = useState(0);
  const t = I18N[settings.language];
  const langs: VortexLanguage[] = ['darija', 'ar', 'fr', 'en'];

  return (
    <div className="relative min-h-screen w-full flex flex-col justify-between bg-[#FAF8F4] dark:bg-[#06070A] text-[#171614] dark:text-[#F3EFE6] px-6 py-10 overflow-hidden">
      <div className="max-w-xl w-full mx-auto flex items-center justify-between">
        <span className="font-display font-bold tracking-[0.2em] text-lg vortex-gold-text">VORTEX</span>
        <button
          type="button"
          onClick={onComplete}
          className="text-sm text-[#5C5548] dark:text-[#9E9686] hover:text-[#D4AF37] min-h-[44px] px-2 cursor-pointer"
        >
          {t.actions.skip}
        </button>
      </div>

      <div className="max-w-xl w-full mx-auto my-8 animate-vortex-fade-up">
        <div className="flex items-center gap-2 mb-8">
          {[0, 1, 2].map((i) => (
            <div
              key={i}
              className={`h-1 flex-1 rounded-full transition-colors duration-300 ${
                i <= step ? 'bg-[#D4AF37]' : 'bg-[#D4AF37]/20'
              }`}
            />
          ))}
        </div>

        {step === 0 && (
          <div className="space-y-6">
            <div className="w-20 h-20 rounded-full overflow-hidden border border-[#D4AF37]/40">
              <img
                src="/src/assets/images/vortex_orb_core_1798488071425.jpg"
                alt="VORTEX"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <h1 className="font-display text-3xl sm:text-4xl font-bold leading-tight">
              {t.onboarding.step1Title}
            </h1>
            <p className="text-base text-[#5C5548] dark:text-[#B8B0A0] leading-relaxed">
              {t.onboarding.step1Body}
            </p>
            <div className="pt-2">
              <label className="block text-sm font-medium text-[#5C5548] dark:text-[#9E9686] mb-2">
                {t.placeholders.yourName}
              </label>
              <input
                type="text"
                value={settings.userName}
                onChange={(e) => onUpdateSettings({ userName: e.target.value })}
                placeholder={t.placeholders.yourName}
                className="w-full h-12 px-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 focus:border-[#D4AF37] focus:outline-none text-sm"
              />
            </div>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <h1 className="font-display text-3xl font-bold">{t.onboarding.step2Title}</h1>
            <p className="text-base text-[#5C5548] dark:text-[#B8B0A0] leading-relaxed">
              {t.onboarding.step2Body}
            </p>

            <div className="space-y-3">
              <div className="text-sm font-medium text-[#5C5548] dark:text-[#9E9686]">{t.sections.language}</div>
              <div className="grid grid-cols-2 gap-3">
                {langs.map((l) => {
                  const active = settings.language === l;
                  return (
                    <button
                      key={l}
                      type="button"
                      onClick={() => onUpdateSettings({ language: l })}
                      className={`min-h-[52px] px-4 rounded-xl border text-start flex items-center justify-between transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#171614] dark:text-[#F3EFE6]'
                          : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686] hover:border-[#D4AF37]/50'
                      }`}
                    >
                      <span className="font-medium text-sm">{LANGUAGE_META[l].nativeLabel}</span>
                      {active && <Check className="w-4 h-4 text-[#D4AF37]" />}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-3 pt-2">
              <div className="text-sm font-medium text-[#5C5548] dark:text-[#9E9686]">{t.sections.theme}</div>
              <div className="grid grid-cols-2 gap-3">
                {(['dark', 'light'] as VortexTheme[]).map((th) => {
                  const active = settings.theme === th;
                  return (
                    <button
                      key={th}
                      type="button"
                      onClick={() => onUpdateSettings({ theme: th })}
                      className={`min-h-[52px] px-4 rounded-xl border flex items-center gap-3 transition-colors cursor-pointer ${
                        active
                          ? 'border-[#D4AF37] bg-[#D4AF37]/12 text-[#171614] dark:text-[#F3EFE6]'
                          : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
                      }`}
                    >
                      {th === 'dark' ? <Moon className="w-4 h-4 text-[#D4AF37]" /> : <Sun className="w-4 h-4 text-[#A67E1E]" />}
                      <span className="text-sm font-medium">
                        {th === 'dark' ? t.sections.darkTheme : t.sections.lightTheme}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div className="w-14 h-14 rounded-2xl bg-[#D4AF37]/12 border border-[#D4AF37]/30 flex items-center justify-center">
              <Shield className="w-6 h-6 text-[#D4AF37]" />
            </div>
            <h1 className="font-display text-3xl font-bold">{t.onboarding.step3Title}</h1>
            <p className="text-base text-[#5C5548] dark:text-[#B8B0A0] leading-relaxed">
              {t.onboarding.step3Body}
            </p>
            <div className="space-y-3 pt-2 text-sm">
              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.confirmCalls}
                  onChange={(e) => onUpdateSettings({ confirmCalls: e.target.checked })}
                  className="mt-1 accent-[#D4AF37] w-4 h-4"
                />
                <span>{t.quickActions.call} / {t.quickActions.message} — {t.sections.pendingConfirmation}</span>
              </label>
              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.consentMemoryStorage}
                  onChange={(e) => onUpdateSettings({ consentMemoryStorage: e.target.checked })}
                  className="mt-1 accent-[#D4AF37] w-4 h-4"
                />
                <span>{t.nav.memory} — {t.actions.confirm}</span>
              </label>
              <label className="flex items-start gap-3 p-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 cursor-pointer">
                <input
                  type="checkbox"
                  checked={settings.autoSpeak}
                  onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
                  className="mt-1 accent-[#D4AF37] w-4 h-4"
                />
                <span>{t.nav.voiceSettings} — {t.actions.speak}</span>
              </label>
            </div>
            <p className="text-xs text-[#5C5548] dark:text-[#9E9686] leading-relaxed">
              {t.honesty.browserNotice}
            </p>
          </div>
        )}
      </div>

      <div className="max-w-xl w-full mx-auto flex items-center justify-between gap-4">
        <button
          type="button"
          onClick={() => setStep((s) => Math.max(0, s - 1))}
          disabled={step === 0}
          className="min-h-[48px] px-5 rounded-xl border border-[#D4AF37]/25 text-sm font-medium disabled:opacity-30 cursor-pointer"
        >
          {t.actions.back}
        </button>

        {step < 2 ? (
          <button
            type="button"
            onClick={() => setStep((s) => s + 1)}
            className="min-h-[48px] px-8 rounded-xl bg-[#D4AF37] text-[#06070A] font-semibold text-sm hover:brightness-110 transition-all cursor-pointer"
          >
            {t.actions.next}
          </button>
        ) : (
          <button
            type="button"
            onClick={onComplete}
            className="min-h-[48px] px-8 rounded-xl bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#E7C86B] text-[#06070A] font-semibold text-sm hover:brightness-110 transition-all cursor-pointer"
          >
            {t.actions.start}
          </button>
        )}
      </div>
    </div>
  );
};
