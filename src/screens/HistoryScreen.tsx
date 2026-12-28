import React, { useState } from 'react';
import { Download, MessageSquare, Search, Trash2 } from 'lucide-react';
import { I18N } from '../lib/i18n';
import type { VortexConversation, VortexLanguage } from '../types/vortex';

interface HistoryScreenProps {
  language: VortexLanguage;
  conversations: VortexConversation[];
  activeConversationId: string | null;
  onSelectConversation: (id: string) => void;
  onDeleteConversation: (id: string) => void;
  onClearHistory: () => void;
}

export const HistoryScreen: React.FC<HistoryScreenProps> = ({
  language,
  conversations,
  activeConversationId,
  onSelectConversation,
  onDeleteConversation,
  onClearHistory,
}) => {
  const t = I18N[language];
  const [query, setQuery] = useState('');

  const filtered = conversations.filter((c) => {
    const q = query.trim().toLowerCase();
    if (!q) return true;
    return (
      c.title.toLowerCase().includes(q) ||
      c.messages.some((m) => m.text.toLowerCase().includes(q))
    );
  });

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(conversations, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `vortex-conversations-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6 animate-vortex-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="font-display text-2xl font-bold">{t.nav.history}</h1>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleExport}
            disabled={conversations.length === 0}
            className="min-h-[40px] px-3.5 rounded-xl border border-[#D4AF37]/25 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>{t.actions.export}</span>
          </button>
          <button
            type="button"
            onClick={onClearHistory}
            disabled={conversations.length === 0}
            className="min-h-[40px] px-3.5 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
          >
            <Trash2 className="w-3.5 h-3.5" />
            <span>{t.actions.clearAll}</span>
          </button>
        </div>
      </div>

      <div className="relative">
        <Search className="w-4 h-4 text-[#9E9686] absolute top-1/2 -translate-y-1/2 start-3.5" />
        <input
          type="text"
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t.placeholders.searchHistory}
          className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
        />
      </div>

      {filtered.length === 0 ? (
        <div className="py-12 text-center text-sm text-[#5C5548] dark:text-[#9E9686]">
          {t.empty.noHistory}
        </div>
      ) : (
        <div className="divide-y divide-[#D4AF37]/15">
          {filtered.map((conv) => {
            const active = conv.id === activeConversationId;
            return (
              <div
                key={conv.id}
                className="flex items-center justify-between gap-3 py-4"
              >
                <button
                  type="button"
                  onClick={() => onSelectConversation(conv.id)}
                  className="flex items-start gap-3 flex-1 min-w-0 text-start cursor-pointer"
                >
                  <div className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${active ? 'bg-[#D4AF37] text-[#06070A]' : 'bg-[#D4AF37]/12 text-[#D4AF37]'}`}>
                    <MessageSquare className="w-4 h-4" />
                  </div>
                  <div className="min-w-0">
                    <div className="text-sm font-semibold truncate">{conv.title}</div>
                    <div className="text-xs text-[#5C5548] dark:text-[#9E9686] font-mono-num mt-0.5">
                      {conv.messages.length} msgs · {new Date(conv.updatedAt).toLocaleString()}
                    </div>
                  </div>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteConversation(conv.id)}
                  aria-label={t.actions.delete}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5C5548] hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};
