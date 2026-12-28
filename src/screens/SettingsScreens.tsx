import React from 'react';
import {
  Download,
  Lock,
  Moon,
  RotateCcw,
  Shield,
  Sun,
  Trash2,
  Volume2,
} from 'lucide-react';
import { I18N, LANGUAGE_META } from '../lib/i18n';
import type {
  ReasoningDepth,
  TtsVoiceName,
  VortexLanguage,
  VortexSettings,
  VortexTheme,
} from '../types/vortex';

interface CommonSettingsProps {
  settings: VortexSettings;
  onUpdateSettings: (patch: Partial<VortexSettings>) => void;
}

export const AISettingsScreen: React.FC<CommonSettingsProps & { aiConfigured: boolean | null }> = ({
  settings,
  onUpdateSettings,
  aiConfigured,
}) => {
  const t = I18N[settings.language];
  const langs: VortexLanguage[] = ['darija', 'ar', 'fr', 'en'];
  const depths: ReasoningDepth[] = ['minimal', 'low', 'medium', 'high'];

  return (
    <div className="space-y-6 animate-vortex-fade-up max-w-3xl">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.nav.aiSettings}</h1>
        <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1">
          Engine: Gemini server-side integration ·{' '}
          {aiConfigured === null ? 'Checking...' : aiConfigured ? 'Ready' : 'Missing server key in Settings > Secrets'}
        </p>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">{t.sections.language}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {langs.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => onUpdateSettings({ language: l })}
              className={`min-h-[48px] px-4 rounded-xl border text-sm font-medium cursor-pointer ${
                settings.language === l
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15 text-[#171614] dark:text-[#F3EFE6]'
                  : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {LANGUAGE_META[l].nativeLabel}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Reasoning Depth</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {depths.map((d) => (
            <button
              key={d}
              type="button"
              onClick={() => onUpdateSettings({ reasoningDepth: d })}
              className={`min-h-[44px] px-4 rounded-xl border text-sm font-medium capitalize cursor-pointer ${
                settings.reasoningDepth === d
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                  : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {d === 'minimal' ? 'Fast (Minimal)' : d}
            </button>
          ))}
        </div>
      </section>

      <section className="divide-y divide-[#D4AF37]/15">
        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Live Web Search Grounding</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Include live search citations when answering current questions.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.useGoogleSearch}
            onChange={(e) => onUpdateSettings({ useGoogleSearch: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Confirm Phone Calls</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Always ask before initiating a call.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.confirmCalls}
            onChange={(e) => onUpdateSettings({ confirmCalls: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Confirm Messages (WhatsApp & SMS)</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Always require confirmation before opening message drafts.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.confirmMessages}
            onChange={(e) => onUpdateSettings({ confirmMessages: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Confirm New Memories</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Ask approval before storing personal preferences.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.confirmMemories}
            onChange={(e) => onUpdateSettings({ confirmMemories: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Offline Command Fallback</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Handle battery, device info, and app launches locally when offline.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.offlineFallbackEnabled}
            onChange={(e) => onUpdateSettings({ offlineFallbackEnabled: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <div className="flex items-center justify-between py-4 gap-4">
          <div>
            <div className="text-sm font-semibold">Context Window</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Previous messages sent per turn ({settings.contextWindowSize}).</div>
          </div>
          <input
            type="range"
            min="4"
            max="20"
            step="2"
            value={settings.contextWindowSize}
            onChange={(e) => onUpdateSettings({ contextWindowSize: Number(e.target.value) })}
            className="accent-[#D4AF37] w-32"
          />
        </div>
      </section>
    </div>
  );
};

export const VoiceSettingsScreen: React.FC<
  CommonSettingsProps & { onTestVoice: () => void; wakeServiceNotice?: string | null }
> = ({ settings, onUpdateSettings, onTestVoice, wakeServiceNotice }) => {
  const t = I18N[settings.language];
  const voices: TtsVoiceName[] = ['Charon', 'Kore', 'Puck', 'Fenrir', 'Zephyr'];

  return (
    <div className="space-y-6 animate-vortex-fade-up max-w-3xl">
      <div className="flex items-center justify-between gap-4">
        <h1 className="font-display text-2xl font-bold">{t.nav.voiceSettings}</h1>
        <button
          type="button"
          onClick={onTestVoice}
          className="min-h-[42px] px-4 rounded-xl bg-[#D4AF37] text-[#06070A] text-xs font-semibold inline-flex items-center gap-2 cursor-pointer"
        >
          <Volume2 className="w-4 h-4" />
          <span>{t.actions.testVoice}</span>
        </button>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Speech Engine</h2>
        <div className="grid grid-cols-2 gap-2.5">
          {([
            ['gemini', 'Gemini Neural Voice'],
            ['native', 'Device Native TTS'],
          ] as const).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => onUpdateSettings({ ttsEngine: key })}
              className={`min-h-[48px] px-4 rounded-xl border text-sm font-medium cursor-pointer ${
                settings.ttsEngine === key
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                  : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">Voice Persona</h2>
        <div className="grid grid-cols-2 sm:grid-cols-5 gap-2.5">
          {voices.map((v) => (
            <button
              key={v}
              type="button"
              onClick={() => onUpdateSettings({ ttsVoice: v })}
              className={`min-h-[44px] px-3 rounded-xl border text-sm font-medium cursor-pointer ${
                settings.ttsVoice === v
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                  : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {v}
            </button>
          ))}
        </div>
      </section>

      <section className="divide-y divide-[#D4AF37]/15">
        <div className="flex items-center justify-between py-4 gap-4">
          <div>
            <div className="text-sm font-semibold">Voice Speed</div>
            <div className="text-xs font-mono-num text-[#5C5548] dark:text-[#9E9686]">{settings.ttsSpeed.toFixed(1)}×</div>
          </div>
          <input
            type="range"
            min="0.7"
            max="1.4"
            step="0.1"
            value={settings.ttsSpeed}
            onChange={(e) => onUpdateSettings({ ttsSpeed: parseFloat(e.target.value) })}
            className="accent-[#D4AF37] w-36"
          />
        </div>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Auto-Speak Replies</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Speak VORTEX answers automatically after replying.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.autoSpeak}
            onChange={(e) => onUpdateSettings({ autoSpeak: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Wake Phrase: "Hey VORTEX"</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686] max-w-md">{t.honesty.wakeWordNotice}</div>
            {wakeServiceNotice && (
              <div className="text-xs text-[#D4AF37] mt-1">{wakeServiceNotice}</div>
            )}
          </div>
          <input
            type="checkbox"
            checked={settings.wakeWordEnabled}
            onChange={(e) => onUpdateSettings({ wakeWordEnabled: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>
      </section>
    </div>
  );
};

export const PrivacySecurityScreen: React.FC<
  CommonSettingsProps & {
    onExportAll: () => void;
    onClearMemories: () => void;
    onClearHistory: () => void;
    onResetAll: () => void;
  }
> = ({ settings, onUpdateSettings, onExportAll, onClearMemories, onClearHistory, onResetAll }) => {
  const t = I18N[settings.language];

  return (
    <div className="space-y-6 animate-vortex-fade-up max-w-3xl">
      <div className="flex items-center gap-3">
        <Lock className="w-6 h-6 text-[#D4AF37]" />
        <h1 className="font-display text-2xl font-bold">{t.nav.privacy}</h1>
      </div>

      <div className="p-5 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 space-y-2 text-sm">
        <div className="flex items-center gap-2 font-semibold text-[#D4AF37]">
          <Shield className="w-4 h-4" />
          <span>Security Architecture</span>
        </div>
        <ul className="space-y-1.5 text-xs text-[#5C5548] dark:text-[#B8B0A0] list-disc ps-5 leading-relaxed">
          <li>All Gemini API requests run exclusively on the server backend; no API keys exist in the client bundle.</li>
          <li>Sensitive actions (phone calls, WhatsApp/SMS drafts, personal memories) require explicit confirmation.</li>
          <li>Conversations, memories, reminders, notes, and tasks are stored locally on your device.</li>
          <li>Microphone listening is visibly indicated and stops immediately when turned off.</li>
        </ul>
      </div>

      <section className="divide-y divide-[#D4AF37]/15">
        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Voice Processing Consent</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Allow microphone audio transcription for commands.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.consentVoiceProcessing}
            onChange={(e) => onUpdateSettings({ consentVoiceProcessing: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>

        <label className="flex items-center justify-between py-4 gap-4 cursor-pointer">
          <div>
            <div className="text-sm font-semibold">Personal Memory Storage Consent</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">Allow VORTEX to propose saving user-approved preferences.</div>
          </div>
          <input
            type="checkbox"
            checked={settings.consentMemoryStorage}
            onChange={(e) => onUpdateSettings({ consentMemoryStorage: e.target.checked })}
            className="accent-[#D4AF37] w-4 h-4"
          />
        </label>
      </section>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2">
        <button
          type="button"
          onClick={onExportAll}
          className="min-h-[48px] px-4 rounded-xl border border-[#D4AF37]/30 hover:border-[#D4AF37] text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Download className="w-4 h-4 text-[#D4AF37]" />
          <span>{t.actions.export}</span>
        </button>

        <button
          type="button"
          onClick={onClearMemories}
          className="min-h-[48px] px-4 rounded-xl border border-[#D4AF37]/25 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear Memories</span>
        </button>

        <button
          type="button"
          onClick={onClearHistory}
          className="min-h-[48px] px-4 rounded-xl border border-[#D4AF37]/25 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>Clear Conversations</span>
        </button>

        <button
          type="button"
          onClick={onResetAll}
          className="min-h-[48px] px-4 rounded-xl border border-red-500/40 text-red-600 dark:text-red-400 text-sm font-medium inline-flex items-center justify-center gap-2 cursor-pointer"
        >
          <RotateCcw className="w-4 h-4" />
          <span>{t.actions.reset}</span>
        </button>
      </div>
    </div>
  );
};

export const AboutVortexScreen: React.FC<CommonSettingsProps & { isNativeAndroid: boolean }> = ({
  settings,
  onUpdateSettings,
  isNativeAndroid,
}) => {
  const t = I18N[settings.language];
  const langs: VortexLanguage[] = ['darija', 'ar', 'fr', 'en'];

  return (
    <div className="space-y-8 animate-vortex-fade-up max-w-3xl">
      <div className="flex flex-col sm:flex-row items-center gap-6 p-6 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20">
        <div className="w-24 h-24 rounded-full overflow-hidden border border-[#D4AF37]/45 shrink-0">
          <img
            src="/src/assets/images/vortex_orb_core_1798488071425.jpg"
            alt="VORTEX emblem"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover"
          />
        </div>
        <div className="text-center sm:text-start space-y-1.5">
          <h1 className="font-display text-3xl font-bold tracking-[0.18em] vortex-gold-text">
            VORTEX
          </h1>
          <p className="text-sm font-medium">{t.brandTagline}</p>
          <p className="text-xs text-[#5C5548] dark:text-[#9E9686] leading-relaxed">
            Advanced Moroccan personal AI assistant built for natural Darija, Arabic, French, and English conversation with native Android Kotlin integration.
          </p>
        </div>
      </div>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">{t.sections.theme}</h2>
        <div className="grid grid-cols-2 gap-3">
          {(['dark', 'light'] as VortexTheme[]).map((th) => (
            <button
              key={th}
              type="button"
              onClick={() => onUpdateSettings({ theme: th })}
              className={`min-h-[48px] px-4 rounded-xl border flex items-center justify-center gap-2 text-sm font-medium cursor-pointer ${
                settings.theme === th
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                  : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {th === 'dark' ? <Moon className="w-4 h-4 text-[#D4AF37]" /> : <Sun className="w-4 h-4 text-[#A67E1E]" />}
              <span>{th === 'dark' ? t.sections.darkTheme : t.sections.lightTheme}</span>
            </button>
          ))}
        </div>
      </section>

      <section className="space-y-3">
        <h2 className="text-sm font-semibold">{t.sections.language}</h2>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
          {langs.map((l) => (
            <button
              key={l}
              type="button"
              onClick={() => onUpdateSettings({ language: l })}
              className={`min-h-[44px] px-3 rounded-xl border text-sm font-medium cursor-pointer ${
                settings.language === l
                  ? 'border-[#D4AF37] bg-[#D4AF37]/15'
                  : 'border-[#D4AF37]/20 bg-[#F2EEE5] dark:bg-[#0F1219] text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {LANGUAGE_META[l].nativeLabel}
            </button>
          ))}
        </div>
      </section>

      <section className="p-5 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18 space-y-2 text-xs text-[#5C5548] dark:text-[#B8B0A0] leading-relaxed">
        <div className="text-sm font-semibold text-[#171614] dark:text-[#F3EFE6]">Architecture Summary</div>
        <p>Runtime: {isNativeAndroid ? t.status.nativeMode : t.status.browserMode}</p>
        <p>Frontend: React 19, TypeScript, Tailwind CSS v4 (RTL/LTR dual-theme)</p>
        <p>Native Android Layer: Kotlin WebView bridge (`android/`) with Intents, SpeechRecognizer, TextToSpeech, NotificationListenerService, AccessibilityService, and foreground microphone wake service.</p>
        <p>AI Layer: Server-side Express API communicating with Google Gemini (`gemini-helium`, `gemini-3.8-flash-lite-tts`, `gemini-3.5-transcribe`) with structured tool calling and explicit user confirmations.</p>
      </section>
    </div>
  );
};
