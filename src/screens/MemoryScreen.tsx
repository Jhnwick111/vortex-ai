import React, { useState } from 'react';
import { Bookmark, Plus, ShieldCheck, Trash2 } from 'lucide-react';
import { I18N } from '../lib/i18n';
import type { MemoryCategory, VortexLanguage, VortexMemory } from '../types/vortex';

interface MemoryScreenProps {
  language: VortexLanguage;
  memories: VortexMemory[];
  consentEnabled: boolean;
  onToggleConsent: (enabled: boolean) => void;
  onAddMemory: (category: MemoryCategory, key: string, value: string) => void;
  onToggleMemory: (id: string) => void;
  onDeleteMemory: (id: string) => void;
  onClearMemories: () => void;
}

export const MemoryScreen: React.FC<MemoryScreenProps> = ({
  language,
  memories,
  consentEnabled,
  onToggleConsent,
  onAddMemory,
  onToggleMemory,
  onDeleteMemory,
  onClearMemories,
}) => {
  const t = I18N[language];
  const [category, setCategory] = useState<MemoryCategory>('preference');
  const [key, setKey] = useState('');
  const [value, setValue] = useState('');

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!key.trim() || !value.trim()) return;
    onAddMemory(category, key.trim(), value.trim());
    setKey('');
    setValue('');
  };

  return (
    <div className="space-y-6 animate-vortex-fade-up">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-2xl font-bold">{t.nav.memory}</h1>
          <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1">
            {memories.filter((m) => m.enabled).length} active · {memories.length} total
          </p>
        </div>
        <button
          type="button"
          onClick={onClearMemories}
          disabled={memories.length === 0}
          className="min-h-[40px] px-3.5 rounded-xl border border-red-500/30 text-red-600 dark:text-red-400 text-xs font-medium inline-flex items-center gap-1.5 disabled:opacity-40 cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>{t.actions.clearAll}</span>
        </button>
      </div>

      <label className="flex items-start justify-between gap-4 p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/20 cursor-pointer">
        <div className="flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-[#D4AF37] shrink-0 mt-0.5" />
          <div className="text-sm">
            <div className="font-semibold">Explicit Memory Consent</div>
            <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-0.5">
              {t.empty.noMemories}
            </p>
          </div>
        </div>
        <input
          type="checkbox"
          checked={consentEnabled}
          onChange={(e) => onToggleConsent(e.target.checked)}
          className="mt-1 accent-[#D4AF37] w-4 h-4 shrink-0"
        />
      </label>

      <form onSubmit={handleSubmit} className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
        <select
          value={category}
          onChange={(e) => setCategory(e.target.value as MemoryCategory)}
          className="sm:col-span-3 min-h-[44px] px-3 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
        >
          <option value="preference">Preference</option>
          <option value="contact">Contact</option>
          <option value="shortcut">Shortcut</option>
          <option value="habit">Habit</option>
          <option value="note">Note</option>
        </select>
        <input
          value={key}
          onChange={(e) => setKey(e.target.value)}
          placeholder={t.placeholders.memoryKey}
          className="sm:col-span-3 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
        />
        <input
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder={t.placeholders.memoryValue}
          className="sm:col-span-4 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
        />
        <button
          type="submit"
          className="sm:col-span-2 min-h-[44px] px-4 rounded-xl bg-[#D4AF37] text-[#06070A] font-semibold text-sm inline-flex items-center justify-center gap-1.5 cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>{t.actions.save}</span>
        </button>
      </form>

      {memories.length === 0 ? (
        <p className="py-8 text-center text-sm text-[#5C5548] dark:text-[#9E9686]">
          {t.empty.noMemories}
        </p>
      ) : (
        <div className="divide-y divide-[#D4AF37]/15">
          {memories.map((mem) => (
            <div key={mem.id} className="flex items-center justify-between gap-4 py-4">
              <div className="flex items-start gap-3 min-w-0">
                <Bookmark className={`w-4 h-4 shrink-0 mt-1 ${mem.enabled ? 'text-[#D4AF37]' : 'text-[#9E9686]'}`} />
                <div className="min-w-0">
                  <div className="text-sm font-semibold">
                    {mem.key} <span className="font-normal text-xs text-[#5C5548] dark:text-[#9E9686]">· {mem.category}</span>
                  </div>
                  <p className="text-sm text-[#5C5548] dark:text-[#B8B0A0] break-words">{mem.value}</p>
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onToggleMemory(mem.id)}
                  className={`min-h-[36px] px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                    mem.enabled ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-[#D4AF37]/20 text-[#9E9686]'
                  }`}
                >
                  {mem.enabled ? t.actions.enable : t.actions.disable}
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteMemory(mem.id)}
                  aria-label={t.actions.delete}
                  className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5C5548] hover:text-red-500 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
