import React from 'react';
import {
  AlertTriangle,
  AppWindow,
  Battery,
  Bell,
  Bookmark,
  Calendar,
  Check,
  CheckSquare,
  FileText,
  MessageSquare,
  Phone,
  Settings,
  Share2,
  Smartphone,
  X,
} from 'lucide-react';
import { I18N } from '../lib/i18n';
import type { VortexLanguage, VortexToolCall } from '../types/vortex';

interface ToolCallCardProps {
  call: VortexToolCall;
  language: VortexLanguage;
  onConfirm: (callId: string) => void;
  onCancel: (callId: string) => void;
}

const TOOL_LABELS: Record<VortexLanguage, Record<VortexToolCall['name'], string>> = {
  darija: {
    open_application: 'فتح تطبيق',
    get_battery_status: 'فحص البطارية',
    get_device_info: 'معلومات الجهاز',
    open_system_settings: 'إعدادات النظام',
    create_reminder: 'تذكير جديد',
    set_alarm: 'ضبط منبّه',
    create_note: 'حفظ ملاحظة',
    manage_task: 'إدارة المهام',
    schedule_event: 'برمجة موعد',
    prepare_message: 'تجهيز رسالة',
    initiate_phone_call: 'اتصال هاتفي',
    share_content: 'مشاركة',
    save_memory: 'حفظ فالذاكرة',
    read_notifications: 'قراءة الإشعارات',
  },
  ar: {
    open_application: 'فتح تطبيق',
    get_battery_status: 'حالة البطارية',
    get_device_info: 'معلومات الجهاز',
    open_system_settings: 'إعدادات النظام',
    create_reminder: 'إنشاء تذكير',
    set_alarm: 'ضبط منبّه',
    create_note: 'حفظ ملاحظة',
    manage_task: 'إدارة المهام',
    schedule_event: 'جدولة موعد',
    prepare_message: 'تجهيز رسالة',
    initiate_phone_call: 'اتصال هاتفي',
    share_content: 'مشاركة',
    save_memory: 'حفظ في الذاكرة',
    read_notifications: 'قراءة الإشعارات',
  },
  fr: {
    open_application: 'Ouvrir une app',
    get_battery_status: 'Niveau batterie',
    get_device_info: 'Infos appareil',
    open_system_settings: 'Paramètres système',
    create_reminder: 'Créer un rappel',
    set_alarm: 'Régler alarme',
    create_note: 'Créer une note',
    manage_task: 'Gérer tâches',
    schedule_event: 'Planifier événement',
    prepare_message: 'Préparer message',
    initiate_phone_call: 'Appel téléphonique',
    share_content: 'Partager',
    save_memory: 'Enregistrer mémoire',
    read_notifications: 'Lire notifications',
  },
  en: {
    open_application: 'Open Application',
    get_battery_status: 'Battery Status',
    get_device_info: 'Device Info',
    open_system_settings: 'System Settings',
    create_reminder: 'Create Reminder',
    set_alarm: 'Set Alarm',
    create_note: 'Create Note',
    manage_task: 'Manage Task',
    schedule_event: 'Schedule Event',
    prepare_message: 'Prepare Message',
    initiate_phone_call: 'Phone Call',
    share_content: 'Share Content',
    save_memory: 'Save Memory',
    read_notifications: 'Read Notifications',
  },
};

const STATUS_LABELS: Record<VortexLanguage, Record<'executed' | 'cancelled' | 'requires_native' | 'failed', string>> = {
  darija: { executed: 'تنفّذ', cancelled: 'ملغي', requires_native: 'APK أندرويد', failed: 'خطأ' },
  ar: { executed: 'تم التنفيذ', cancelled: 'ملغي', requires_native: 'يتطلب APK', failed: 'فشل' },
  fr: { executed: 'Exécuté', cancelled: 'Annulé', requires_native: 'APK requis', failed: 'Erreur' },
  en: { executed: 'Done', cancelled: 'Cancelled', requires_native: 'APK only', failed: 'Failed' },
};

function getToolIcon(name: VortexToolCall['name']) {
  switch (name) {
    case 'open_application': return AppWindow;
    case 'get_battery_status': return Battery;
    case 'get_device_info': return Smartphone;
    case 'open_system_settings': return Settings;
    case 'create_reminder':
    case 'set_alarm': return Bell;
    case 'create_note': return FileText;
    case 'manage_task': return CheckSquare;
    case 'schedule_event': return Calendar;
    case 'prepare_message': return MessageSquare;
    case 'initiate_phone_call': return Phone;
    case 'share_content': return Share2;
    case 'save_memory': return Bookmark;
    case 'read_notifications': return Bell;
    default: return Settings;
  }
}

export const ToolCallCard: React.FC<ToolCallCardProps> = ({
  call,
  language,
  onConfirm,
  onCancel,
}) => {
  const t = I18N[language];
  const Icon = getToolIcon(call.name);
  const label = TOOL_LABELS[language][call.name] || call.name.replace(/_/g, ' ');
  const statusText = STATUS_LABELS[language];

  const summaryArgs = Object.entries(call.args)
    .filter(([, v]) => v !== undefined && v !== null && String(v).trim() !== '')
    .map(([k, v]) => `${k}: ${String(v)}`)
    .join(' · ');

  return (
    <div className="mt-3 p-3.5 rounded-xl bg-[#FAF8F4] dark:bg-[#0B0D12] border border-[#D4AF37]/25 space-y-2">
      <div className="flex items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg bg-[#D4AF37]/12 flex items-center justify-center shrink-0 mt-0.5">
            <Icon className="w-4 h-4 text-[#D4AF37]" />
          </div>
          <div className="min-w-0">
            <div className="text-sm font-semibold text-[#171614] dark:text-[#F3EFE6]">
              {label}
            </div>
            {summaryArgs && (
              <div className="text-xs text-[#5C5548] dark:text-[#9E9686] break-words mt-0.5">
                {summaryArgs}
              </div>
            )}
          </div>
        </div>

        <span className="text-xs font-medium shrink-0 text-[#5C5548] dark:text-[#9E9686]">
          {call.status === 'executed' && (
            <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
              <Check className="w-3.5 h-3.5" /> {statusText.executed}
            </span>
          )}
          {call.status === 'cancelled' && (
            <span className="inline-flex items-center gap-1">
              <X className="w-3.5 h-3.5" /> {statusText.cancelled}
            </span>
          )}
          {call.status === 'requires_native' && (
            <span className="inline-flex items-center gap-1 text-amber-700 dark:text-amber-400">
              <AlertTriangle className="w-3.5 h-3.5" /> {statusText.requires_native}
            </span>
          )}
          {call.status === 'failed' && (
            <span className="inline-flex items-center gap-1 text-red-700 dark:text-red-400">
              <AlertTriangle className="w-3.5 h-3.5" /> {statusText.failed}
            </span>
          )}
        </span>
      </div>

      {call.resultMessage && (
        <p className="text-xs text-[#5C5548] dark:text-[#B8B0A0] leading-relaxed">
          {call.resultMessage}
        </p>
      )}

      {call.status === 'pending_confirmation' && (
        <div className="flex items-center gap-2 pt-1">
          <button
            type="button"
            onClick={() => onConfirm(call.id)}
            className="min-h-[40px] px-4 rounded-lg bg-[#D4AF37] text-[#06070A] text-xs font-semibold hover:brightness-110 transition-all cursor-pointer"
          >
            {t.actions.confirm}
          </button>
          <button
            type="button"
            onClick={() => onCancel(call.id)}
            className="min-h-[40px] px-4 rounded-lg border border-[#D4AF37]/30 text-xs font-medium text-[#5C5548] dark:text-[#B8B0A0] hover:border-[#D4AF37]/60 cursor-pointer"
          >
            {t.actions.cancel}
          </button>
        </div>
      )}
    </div>
  );
};
