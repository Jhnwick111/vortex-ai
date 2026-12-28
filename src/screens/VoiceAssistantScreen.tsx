import React from 'react';
import { Mic, MicOff, Radio, Square, Volume2 } from 'lucide-react';
import { VortexOrb, type OrbState } from '../components/VortexOrb';
import { VoiceWaveform } from '../components/VoiceWaveform';
import { I18N } from '../lib/i18n';
import type { VortexLanguage, VortexMessage, VortexSettings } from '../types/vortex';

interface VoiceAssistantScreenProps {
  language: VortexLanguage;
  orbState: OrbState;
  amplitude: number;
  analyser: AnalyserNode | null;
  liveTranscript: string;
  lastAssistantReply: VortexMessage | null;
  voiceError: string | null;
  wakeServiceNotice?: string | null;
  settings: VortexSettings;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onUpdateSettings: (patch: Partial<VortexSettings>) => void;
  onSpeakText: (text: string) => void;
  onQuickPrompt: (text: string) => void;
}

export const VoiceAssistantScreen: React.FC<VoiceAssistantScreenProps> = ({
  language,
  orbState,
  amplitude,
  analyser,
  liveTranscript,
  lastAssistantReply,
  voiceError,
  wakeServiceNotice,
  settings,
  onToggleListening,
  onStopSpeaking,
  onUpdateSettings,
  onSpeakText,
  onQuickPrompt,
}) => {
  const t = I18N[language];

  const statusText =
    orbState === 'listening'
      ? t.status.listening
      : orbState === 'thinking'
      ? t.status.thinking
      : orbState === 'speaking'
      ? t.status.speaking
      : orbState === 'offline'
      ? t.status.offline
      : t.status.idle;

  return (
    <div className="min-h-[72vh] flex flex-col items-center justify-between text-center py-4 gap-6 animate-vortex-fade-up">
      <div className="space-y-1">
        <p className="text-xs tracking-[0.2em] text-[#D4AF37]">
          {settings.wakeWordEnabled ? t.status.wakeActive : t.status.wakeOff}
        </p>
        <h1 className="font-display text-2xl sm:text-3xl font-bold">{statusText}</h1>
      </div>

      <div className="flex flex-col items-center gap-6 w-full max-w-lg">
        <VortexOrb
          state={orbState}
          amplitude={amplitude}
          size="xl"
          onClick={orbState === 'speaking' ? onStopSpeaking : onToggleListening}
          ariaLabel={t.actions.talk}
        />

        <VoiceWaveform state={orbState} analyser={analyser} height={64} />

        {/* Live transcript or last response */}
        <div className="w-full min-h-[76px] p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 flex flex-col items-center justify-center gap-2">
          {liveTranscript ? (
            <p className="text-base font-medium text-[#171614] dark:text-[#F3EFE6]">
              “{liveTranscript}”
            </p>
          ) : lastAssistantReply ? (
            <>
              <p className="text-base text-[#171614] dark:text-[#F3EFE6] leading-relaxed">
                {lastAssistantReply.text}
              </p>
              <button
                type="button"
                onClick={() => onSpeakText(lastAssistantReply.text)}
                className="inline-flex items-center gap-1.5 text-xs text-[#D4AF37] hover:underline cursor-pointer min-h-[32px]"
              >
                <Volume2 className="w-3.5 h-3.5" />
                {t.actions.speak}
              </button>
            </>
          ) : (
            <p className="text-sm text-[#5C5548] dark:text-[#9E9686]">{t.greeting}</p>
          )}
        </div>

        {voiceError && (
          <p className="text-xs text-red-700 dark:text-red-400">{voiceError}</p>
        )}
      </div>

      {/* Primary voice controls */}
      <div className="w-full max-w-lg space-y-4">
        <div className="flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onToggleListening}
            className={`min-h-[56px] px-8 rounded-2xl font-semibold text-sm inline-flex items-center gap-2.5 transition-all cursor-pointer active:scale-[0.98] ${
              orbState === 'listening'
                ? 'bg-red-600 text-white hover:bg-red-700'
                : 'bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#E7C86B] text-[#06070A] hover:brightness-110'
            }`}
          >
            {orbState === 'listening' ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
            <span>{orbState === 'listening' ? t.actions.stop : t.actions.talk}</span>
          </button>

          {orbState === 'speaking' && (
            <button
              type="button"
              onClick={onStopSpeaking}
              className="min-h-[56px] px-6 rounded-2xl border border-[#D4AF37]/40 text-sm font-medium inline-flex items-center gap-2 cursor-pointer"
            >
              <Square className="w-4 h-4 fill-current" />
              <span>{t.actions.stop}</span>
            </button>
          )}
        </div>

        {/* Wake word & speed strip */}
        <div className="flex flex-wrap items-center justify-between gap-4 p-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/15 text-xs">
          <button
            type="button"
            onClick={() => onUpdateSettings({ wakeWordEnabled: !settings.wakeWordEnabled })}
            className={`inline-flex items-center gap-2 min-h-[38px] px-3 rounded-lg border transition-colors cursor-pointer ${
              settings.wakeWordEnabled
                ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#171614] dark:text-[#F3EFE6]'
                : 'border-[#D4AF37]/20 text-[#5C5548] dark:text-[#9E9686]'
            }`}
          >
            <Radio className="w-3.5 h-3.5 text-[#D4AF37]" />
            <span>"Hey VORTEX" · {settings.wakeWordEnabled ? t.actions.enable : t.actions.disable}</span>
          </button>

          <label className="inline-flex items-center gap-2.5 text-[#5C5548] dark:text-[#9E9686]">
            <span>{settings.ttsSpeed.toFixed(1)}×</span>
            <input
              type="range"
              min="0.7"
              max="1.4"
              step="0.1"
              value={settings.ttsSpeed}
              onChange={(e) => onUpdateSettings({ ttsSpeed: parseFloat(e.target.value) })}
              className="accent-[#D4AF37] w-24"
            />
          </label>
        </div>

        <p className="text-xs text-[#5C5548] dark:text-[#9E9686] leading-relaxed">
          {t.honesty.wakeWordNotice}
        </p>
        {wakeServiceNotice && (
          <p className="text-xs text-[#D4AF37]">{wakeServiceNotice}</p>
        )}

        {/* Suggested spoken commands */}
        <div className="flex flex-wrap justify-center gap-2 pt-1">
          {t.suggestions.slice(0, 4).map((s) => (
            <button
              key={s}
              type="button"
              onClick={() => onQuickPrompt(s)}
              className="text-xs px-3 py-2 rounded-lg border border-[#D4AF37]/20 hover:border-[#D4AF37]/50 text-[#5C5548] dark:text-[#B8B0A0] transition-colors cursor-pointer"
            >
              {s}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
};
