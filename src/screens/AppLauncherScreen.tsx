import React, { useState } from 'react';
import {
  Calculator,
  Calendar,
  Camera,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  MessageSquare,
  Music,
  Phone,
  PlayCircle,
  Search,
  Send,
  Settings,
} from 'lucide-react';
import { ANDROID_APPS } from '../lib/apps';
import { launchApplication } from '../lib/deviceBridge';
import { I18N } from '../lib/i18n';
import type { NativeAppDef, VortexLanguage } from '../types/vortex';

interface AppLauncherScreenProps {
  language: VortexLanguage;
  isNativeAndroid: boolean;
}

const APP_ICONS: Record<string, React.ComponentType<{ className?: string }>> = {
  whatsapp: MessageCircle,
  youtube: PlayCircle,
  chrome: Globe,
  maps: MapPin,
  settings: Settings,
  phone: Phone,
  messages: MessageSquare,
  camera: Camera,
  calendar: Calendar,
  calculator: Calculator,
  telegram: Send,
  spotify: Music,
};

export const AppLauncherScreen: React.FC<AppLauncherScreenProps> = ({
  language,
  isNativeAndroid,
}) => {
  const t = I18N[language];
  const [query, setQuery] = useState('');
  const [category, setCategory] = useState<'all' | NativeAppDef['category']>('all');
  const [notice, setNotice] = useState<string | null>(null);

  const filtered = ANDROID_APPS.filter((app) => {
    const matchCat = category === 'all' || app.category === category;
    const q = query.trim().toLowerCase();
    const matchQuery = !q || app.name.toLowerCase().includes(q) || app.packageName.toLowerCase().includes(q);
    return matchCat && matchQuery;
  });

  const handleLaunch = (app: NativeAppDef) => {
    const res = launchApplication(app.name);
    setNotice(res.message);
  };

  return (
    <div className="space-y-6 animate-vortex-fade-up">
      <div>
        <h1 className="font-display text-2xl font-bold">{t.nav.launcher}</h1>
        <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1">
          {isNativeAndroid ? t.status.nativeMode : t.honesty.browserNotice}
        </p>
      </div>

      <div className="flex flex-col sm:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#9E9686] absolute top-1/2 -translate-y-1/2 start-3.5" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.sections.allApps}
            className="w-full min-h-[44px] ps-10 pe-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 focus:border-[#D4AF37] focus:outline-none text-sm"
          />
        </div>
        <div className="flex flex-wrap gap-1 p-1 bg-[#F2EEE5] dark:bg-[#0F1219] rounded-xl border border-[#D4AF37]/15">
          {(['all', 'communication', 'media', 'navigation', 'productivity', 'system'] as const).map((cat) => (
            <button
              key={cat}
              type="button"
              onClick={() => setCategory(cat)}
              className={`min-h-[36px] px-3 rounded-lg text-xs font-medium capitalize cursor-pointer ${
                category === cat
                  ? 'bg-[#D4AF37] text-[#06070A] font-semibold'
                  : 'text-[#5C5548] dark:text-[#9E9686]'
              }`}
            >
              {cat}
            </button>
          ))}
        </div>
      </div>

      {notice && (
        <div className="p-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-xs text-[#171614] dark:text-[#E7E2D5]">
          {notice}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
        {filtered.map((app) => {
          const Icon = APP_ICONS[app.id] || Globe;
          return (
            <button
              key={app.id}
              type="button"
              onClick={() => handleLaunch(app)}
              className="p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/15 hover:border-[#D4AF37]/55 transition-colors flex items-center justify-between gap-3 text-start cursor-pointer"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <div className="w-11 h-11 rounded-xl bg-[#D4AF37]/12 flex items-center justify-center shrink-0">
                  <Icon className="w-5 h-5 text-[#D4AF37]" />
                </div>
                <div className="min-w-0">
                  <div className="font-semibold text-sm truncate">{app.name}</div>
                  <div className="text-xs text-[#5C5548] dark:text-[#9E9686] truncate">
                    {app.descriptionKey}
                  </div>
                </div>
              </div>
              <ExternalLink className="w-4 h-4 text-[#9E9686] shrink-0" />
            </button>
          );
        })}
      </div>
    </div>
  );
};
