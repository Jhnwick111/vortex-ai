import React, { useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Bell,
  FileText,
  MessageSquare,
  Mic,
  Phone,
  Send,
  Settings,
  Smartphone,
  Square,
  Wifi,
  WifiOff,
} from 'lucide-react';
import { VortexOrb, type OrbState } from '../components/VortexOrb';
import { VoiceWaveform } from '../components/VoiceWaveform';
import { I18N } from '../lib/i18n';
import type {
  DeviceStatus,
  VortexLanguage,
  VortexMessage,
  VortexScreen,
} from '../types/vortex';

interface DashboardScreenProps {
  language: VortexLanguage;
  userName: string;
  orbState: OrbState;
  amplitude: number;
  analyser: AnalyserNode | null;
  deviceStatus: DeviceStatus;
  messages: VortexMessage[];
  wakeWordActive: boolean;
  onToggleListening: () => void;
  onStopSpeaking: () => void;
  onSendMessage: (text: string) => void;
  onNavigate: (screen: VortexScreen) => void;
}

export const DashboardScreen: React.FC<DashboardScreenProps> = ({
  language,
  userName,
  orbState,
  amplitude,
  analyser,
  deviceStatus,
  messages,
  wakeWordActive,
  onToggleListening,
  onStopSpeaking,
  onSendMessage,
  onNavigate,
}) => {
  const [input, setInput] = useState('');
  const t = I18N[language];

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed) return;
    setInput('');
    onSendMessage(trimmed);
  };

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

  const recent = messages.slice(-3);

  const quickItems = [
    { label: t.quickActions.openWhatsapp, icon: Smartphone, prompt: t.suggestions[0] },
    { label: t.quickActions.battery, icon: Battery, prompt: t.suggestions[1] },
    { label: t.quickActions.reminder, icon: Bell, prompt: t.suggestions[2] },
    { label: t.quickActions.note, icon: FileText, prompt: language === 'darija' ? 'سجل ليا ملاحظة: نشري الحليب والخبز' : 'Save a note: Buy milk and bread' },
    { label: t.quickActions.message, icon: MessageSquare, prompt: language === 'darija' ? 'وجد رسالة واتساب لمحمد: غادي نوصل مع الخمسة' : 'Draft a WhatsApp message to Mohammed: I will arrive at 5' },
    { label: t.quickActions.call, icon: Phone, prompt: t.suggestions[3] },
  ];

  return (
    <div className="space-y-8 animate-vortex-fade-up">
      {/* Clean unboxed top live status row */}
      <div className="flex flex-wrap items-center justify-between gap-4 pb-4 border-b border-[#D4AF37]/15 text-xs text-[#5C5548] dark:text-[#9E9686]">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
          <span className="inline-flex items-center gap-1.5 font-medium text-[#171614] dark:text-[#F3EFE6]">
            {deviceStatus.online ? (
              <Wifi className="w-3.5 h-3.5 text-[#D4AF37]" />
            ) : (
              <WifiOff className="w-3.5 h-3.5 text-amber-600" />
            )}
            {deviceStatus.online ? t.status.online : t.status.offline}
          </span>
          <span aria-hidden="true">·</span>
          <span className="inline-flex items-center gap-1.5 font-mono-num">
            {deviceStatus.batteryCharging ? (
              <BatteryCharging className="w-3.5 h-3.5 text-[#D4AF37]" />
            ) : (
              <Battery className="w-3.5 h-3.5 text-[#D4AF37]" />
            )}
            {deviceStatus.batteryLevel !== null ? `${deviceStatus.batteryLevel}%` : t.status.batteryUnknown}
          </span>
          <span aria-hidden="true">·</span>
          <span>{deviceStatus.isNativeAndroid ? t.status.nativeMode : t.status.browserMode}</span>
        </div>

        <button
          type="button"
          onClick={() => onNavigate('ai-settings')}
          className="inline-flex items-center gap-1.5 hover:text-[#D4AF37] transition-colors cursor-pointer min-h-[36px]"
        >
          <Settings className="w-3.5 h-3.5" />
          <span>{t.nav.aiSettings}</span>
        </button>
      </div>

      {/* Main focal hero split on desktop, stacked thumb-friendly on mobile */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <div className="lg:col-span-7 flex flex-col items-center text-center py-4">
          <p className="text-xs tracking-[0.18em] text-[#D4AF37] mb-2">
            {userName ? `${userName} · ${statusText}` : statusText}
          </p>
          <h1 className="font-display text-2xl sm:text-3xl font-bold mb-6 max-w-md leading-snug">
            {wakeWordActive ? t.status.wakeActive : t.greeting}
          </h1>

          <VortexOrb
            state={orbState}
            amplitude={amplitude}
            size="lg"
            onClick={orbState === 'speaking' ? onStopSpeaking : onToggleListening}
            ariaLabel={t.actions.talk}
          />

          <div className="w-full max-w-sm mt-5">
            <VoiceWaveform state={orbState} analyser={analyser} height={48} />
          </div>

          <div className="flex items-center gap-3 mt-5">
            <button
              type="button"
              onClick={onToggleListening}
              className={`min-h-[48px] px-7 rounded-xl font-semibold text-sm inline-flex items-center gap-2.5 transition-all cursor-pointer active:scale-[0.98] ${
                orbState === 'listening'
                  ? 'bg-red-600 text-white hover:bg-red-700'
                  : 'bg-gradient-to-r from-[#C59B27] via-[#D4AF37] to-[#E7C86B] text-[#06070A] hover:brightness-110'
              }`}
            >
              {orbState === 'listening' ? <Square className="w-4 h-4 fill-current" /> : <Mic className="w-4 h-4" />}
              <span>{orbState === 'listening' ? t.actions.stop : t.actions.talk}</span>
            </button>

            {orbState === 'speaking' && (
              <button
                type="button"
                onClick={onStopSpeaking}
                className="min-h-[48px] px-5 rounded-xl border border-[#D4AF37]/35 text-sm font-medium hover:border-[#D4AF37] cursor-pointer"
              >
                {t.actions.stop}
              </button>
            )}
          </div>

          {/* Command input */}
          <form onSubmit={handleSubmit} className="w-full max-w-xl mt-7 flex items-center gap-2">
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder={t.placeholders.command}
              className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 focus:border-[#D4AF37] focus:outline-none text-sm"
            />
            <button
              type="submit"
              disabled={!input.trim() || orbState === 'thinking'}
              aria-label={t.actions.send}
              className="min-h-[48px] min-w-[48px] rounded-xl bg-[#D4AF37] text-[#06070A] flex items-center justify-center disabled:opacity-40 hover:brightness-110 transition-all cursor-pointer"
            >
              <Send className="w-4 h-4" />
            </button>
          </form>
        </div>

        {/* Right column: quick actions & recent history */}
        <div className="lg:col-span-5 space-y-6">
          <section className="space-y-3">
            <h2 className="text-sm font-semibold text-[#5C5548] dark:text-[#9E9686]">
              {t.sections.quickControls}
            </h2>
            <div className="grid grid-cols-2 gap-2.5">
              {quickItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.label}
                    type="button"
                    onClick={() => onSendMessage(item.prompt)}
                    className="min-h-[56px] p-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/15 hover:border-[#D4AF37]/50 transition-colors text-start flex items-center gap-3 cursor-pointer"
                  >
                    <div className="w-9 h-9 rounded-lg bg-[#D4AF37]/10 flex items-center justify-center shrink-0">
                      <Icon className="w-4 h-4 text-[#D4AF37]" />
                    </div>
                    <span className="text-sm font-medium leading-tight">{item.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          <section className="space-y-3 pt-2 border-t border-[#D4AF37]/15">
            <div className="flex items-center justify-between">
              <h2 className="text-sm font-semibold text-[#5C5548] dark:text-[#9E9686]">
                {t.sections.recentMessages}
              </h2>
              <button
                type="button"
                onClick={() => onNavigate('chat')}
                className="text-xs font-medium text-[#D4AF37] hover:underline cursor-pointer min-h-[36px]"
              >
                {t.nav.chat}
              </button>
            </div>
            {recent.length === 0 ? (
              <p className="text-sm text-[#5C5548] dark:text-[#9E9686] py-3">
                {t.empty.noMessages}
              </p>
            ) : (
              <div className="space-y-2.5">
                {recent.map((m) => (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => onNavigate('chat')}
                    className="w-full text-start p-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/15 hover:border-[#D4AF37]/40 transition-colors cursor-pointer"
                  >
                    <div className="text-xs text-[#D4AF37] mb-1">
                      {m.role === 'assistant' ? 'VORTEX' : userName || 'You'}
                    </div>
                    <p className="text-sm line-clamp-2 text-[#171614] dark:text-[#E7E2D5]">
                      {m.text}
                    </p>
                  </button>
                ))}
              </div>
            )}
          </section>
        </div>
      </div>
    </div>
  );
};
