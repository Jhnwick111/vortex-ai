import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, ExternalLink, Mic, Plus, Send, Volume2 } from 'lucide-react';
import { ToolCallCard } from '../components/ToolCallCard';
import { I18N } from '../lib/i18n';
import { sanitizeExternalUrl } from '../lib/deviceBridge';
import type { VortexLanguage, VortexMessage } from '../types/vortex';

interface ChatScreenProps {
  language: VortexLanguage;
  userName: string;
  messages: VortexMessage[];
  isThinking: boolean;
  isListening: boolean;
  onSendMessage: (text: string) => void;
  onToggleListening: () => void;
  onNewChat: () => void;
  onSpeakText: (text: string) => void;
  onConfirmToolCall: (messageId: string, callId: string) => void;
  onCancelToolCall: (messageId: string, callId: string) => void;
}

export const ChatScreen: React.FC<ChatScreenProps> = ({
  language,
  userName,
  messages,
  isThinking,
  isListening,
  onSendMessage,
  onToggleListening,
  onNewChat,
  onSpeakText,
  onConfirmToolCall,
  onCancelToolCall,
}) => {
  const [input, setInput] = useState('');
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const t = I18N[language];

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages.length, isThinking]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || isThinking) return;
    setInput('');
    onSendMessage(trimmed);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedId(id);
      setTimeout(() => setCopiedId(null), 1500);
    } catch {
      // Clipboard blocked
    }
  };

  return (
    <div className="flex flex-col h-[calc(100vh-148px)] lg:h-[calc(100vh-96px)] animate-vortex-fade-up">
      <div className="flex items-center justify-between pb-4 border-b border-[#D4AF37]/15 shrink-0">
        <div>
          <h1 className="font-display text-xl font-bold">{t.nav.chat}</h1>
          <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-0.5">
            {t.brandTagline}
          </p>
        </div>
        <button
          type="button"
          onClick={onNewChat}
          className="min-h-[40px] px-4 rounded-xl border border-[#D4AF37]/25 hover:border-[#D4AF37] text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>{t.actions.newChat}</span>
        </button>
      </div>

      {/* Messages area */}
      <div className="flex-1 overflow-y-auto py-5 space-y-5 px-1">
        {messages.length === 0 ? (
          <div className="flex flex-col items-center justify-center text-center py-12 space-y-5">
            <div className="w-16 h-16 rounded-full overflow-hidden border border-[#D4AF37]/35">
              <img
                src="/src/assets/images/vortex_orb_core_1798488071425.jpg"
                alt="VORTEX"
                referrerPolicy="no-referrer"
                className="w-full h-full object-cover"
              />
            </div>
            <p className="text-base max-w-md text-[#171614] dark:text-[#E7E2D5] leading-relaxed">
              {t.greeting}
            </p>
            <div className="flex flex-wrap justify-center gap-2 max-w-lg">
              {t.suggestions.map((s) => (
                <button
                  key={s}
                  type="button"
                  onClick={() => onSendMessage(s)}
                  className="text-xs px-3.5 py-2 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 hover:border-[#D4AF37]/55 transition-colors cursor-pointer"
                >
                  {s}
                </button>
              ))}
            </div>
          </div>
        ) : (
          messages.map((msg) => {
            const isUser = msg.role === 'user';
            return (
              <div
                key={msg.id}
                className={`flex flex-col ${isUser ? 'items-end' : 'items-start'}`}
              >
                <div
                  className={`max-w-[88%] sm:max-w-[78%] rounded-2xl px-4 py-3.5 ${
                    isUser
                      ? 'bg-[#D4AF37] text-[#06070A] font-medium'
                      : msg.error
                      ? 'bg-red-500/10 border border-red-500/35 text-[#171614] dark:text-[#F3EFE6]'
                      : 'bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 text-[#171614] dark:text-[#F3EFE6]'
                  }`}
                >
                  <div
                    className={`flex items-center justify-between gap-4 text-[11px] mb-1.5 ${
                      isUser ? 'text-[#06070A]/70' : 'text-[#5C5548] dark:text-[#9E9686]'
                    }`}
                  >
                    <span className="font-semibold">
                      {isUser ? userName || 'You' : 'VORTEX'}
                      {msg.offline ? ` · ${t.status.offline}` : ''}
                    </span>
                    <span className="font-mono-num">
                      {new Date(msg.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                    </span>
                  </div>

                  <p className="text-sm leading-relaxed whitespace-pre-wrap" dir="auto">
                    {msg.text}
                  </p>

                  {msg.toolCalls && msg.toolCalls.length > 0 && (
                    <div className="mt-2 space-y-2">
                      {msg.toolCalls.map((call) => (
                        <ToolCallCard
                          key={call.id}
                          call={call}
                          language={language}
                          onConfirm={(callId) => onConfirmToolCall(msg.id, callId)}
                          onCancel={(callId) => onCancelToolCall(msg.id, callId)}
                        />
                      ))}
                    </div>
                  )}

                  {msg.sources && msg.sources.length > 0 && (
                    <div className="mt-3 pt-2.5 border-t border-[#D4AF37]/15 space-y-1.5">
                      <div className="text-[11px] font-medium text-[#D4AF37]">
                        {t.sections.sources}
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {msg.sources.map((src) => {
                          const safe = sanitizeExternalUrl(src.url);
                          if (!safe) return null;
                          return (
                            <a
                              key={safe}
                              href={safe}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="inline-flex items-center gap-1 text-xs underline text-[#5C5548] dark:text-[#B8B0A0] hover:text-[#D4AF37]"
                            >
                              <span>{src.title || safe}</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          );
                        })}
                      </div>
                    </div>
                  )}

                  {!isUser && !msg.error && (
                    <div className="flex items-center gap-3 mt-2.5 pt-2 border-t border-[#D4AF37]/10">
                      <button
                        type="button"
                        onClick={() => onSpeakText(msg.text)}
                        className="inline-flex items-center gap-1 text-xs text-[#5C5548] dark:text-[#9E9686] hover:text-[#D4AF37] cursor-pointer min-h-[28px]"
                      >
                        <Volume2 className="w-3.5 h-3.5" />
                        <span>{t.actions.speak}</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => handleCopy(msg.id, msg.text)}
                        className="inline-flex items-center gap-1 text-xs text-[#5C5548] dark:text-[#9E9686] hover:text-[#D4AF37] cursor-pointer min-h-[28px]"
                      >
                        {copiedId === msg.id ? <Check className="w-3.5 h-3.5 text-[#D4AF37]" /> : <Copy className="w-3.5 h-3.5" />}
                        <span>{t.actions.copy}</span>
                      </button>
                    </div>
                  )}
                </div>
              </div>
            );
          })
        )}

        {isThinking && (
          <div className="flex justify-start">
            <div className="px-4 py-3 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 text-sm text-[#5C5548] dark:text-[#B8B0A0]">
              {t.status.thinking}
            </div>
          </div>
        )}
        <div ref={bottomRef} />
      </div>

      {/* Input composer */}
      <form onSubmit={handleSubmit} className="pt-3 border-t border-[#D4AF37]/15 flex items-center gap-2 shrink-0">
        <button
          type="button"
          onClick={onToggleListening}
          aria-label={t.actions.talk}
          className={`min-h-[48px] min-w-[48px] rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
            isListening
              ? 'bg-red-600 border-red-600 text-white'
              : 'bg-[#F2EEE5] dark:bg-[#0F1219] border-[#D4AF37]/25 hover:border-[#D4AF37] text-[#D4AF37]'
          }`}
        >
          <Mic className="w-4 h-4" />
        </button>

        <input
          type="text"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          placeholder={t.placeholders.command}
          className="flex-1 min-h-[48px] px-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 focus:border-[#D4AF37] focus:outline-none text-sm"
        />

        <button
          type="submit"
          disabled={!input.trim() || isThinking}
          aria-label={t.actions.send}
          className="min-h-[48px] min-w-[48px] rounded-xl bg-[#D4AF37] text-[#06070A] flex items-center justify-center disabled:opacity-40 hover:brightness-110 cursor-pointer"
        >
          <Send className="w-4 h-4" />
        </button>
      </form>
    </div>
  );
};
