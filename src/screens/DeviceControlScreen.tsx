import React, { useState } from 'react';
import {
  Battery,
  BatteryCharging,
  Bell,
  Bluetooth,
  Check,
  FileText,
  HardDrive,
  MapPin,
  Plus,
  RefreshCw,
  Smartphone,
  Sun,
  Trash2,
  Volume2,
  Wifi,
} from 'lucide-react';
import { I18N } from '../lib/i18n';
import { openSystemSettingsBridge, readNotificationsBridge } from '../lib/deviceBridge';
import type {
  DeviceStatus,
  VortexAlarm,
  VortexEvent,
  VortexLanguage,
  VortexNote,
  VortexReminder,
  VortexTask,
} from '../types/vortex';

interface DeviceControlScreenProps {
  language: VortexLanguage;
  deviceStatus: DeviceStatus;
  reminders: VortexReminder[];
  alarms: VortexAlarm[];
  notes: VortexNote[];
  tasks: VortexTask[];
  events: VortexEvent[];
  onRefreshDevice: () => void;
  onAddReminder: (title: string, datetime: string) => void;
  onToggleReminder: (id: string) => void;
  onDeleteReminder: (id: string) => void;
  onAddAlarm: (time: string, label: string) => void;
  onToggleAlarm: (id: string) => void;
  onDeleteAlarm: (id: string) => void;
  onAddNote: (title: string, content: string) => void;
  onDeleteNote: (id: string) => void;
  onAddTask: (title: string) => void;
  onToggleTask: (id: string) => void;
  onDeleteTask: (id: string) => void;
  onAddEvent: (title: string, date: string, time?: string, location?: string) => void;
  onDeleteEvent: (id: string) => void;
}

type ProductivityTab = 'reminders' | 'alarms' | 'notes' | 'tasks' | 'events' | 'notifications';

export const DeviceControlScreen: React.FC<DeviceControlScreenProps> = ({
  language,
  deviceStatus,
  reminders,
  alarms,
  notes,
  tasks,
  events,
  onRefreshDevice,
  onAddReminder,
  onToggleReminder,
  onDeleteReminder,
  onAddAlarm,
  onToggleAlarm,
  onDeleteAlarm,
  onAddNote,
  onDeleteNote,
  onAddTask,
  onToggleTask,
  onDeleteTask,
  onAddEvent,
  onDeleteEvent,
}) => {
  const t = I18N[language];
  const [tab, setTab] = useState<ProductivityTab>('reminders');
  const [feedback, setFeedback] = useState<string | null>(null);

  const [remTitle, setRemTitle] = useState('');
  const [remTime, setRemTime] = useState('');
  const [alarmTime, setAlarmTime] = useState('07:30');
  const [alarmLabel, setAlarmLabel] = useState('');
  const [noteTitle, setNoteTitle] = useState('');
  const [noteBody, setNoteBody] = useState('');
  const [taskTitle, setTaskTitle] = useState('');
  const [evTitle, setEvTitle] = useState('');
  const [evDate, setEvDate] = useState('');
  const [evTime, setEvTime] = useState('');
  const [evLocation, setEvLocation] = useState('');

  const handleSetting = (setting: string) => {
    const res = openSystemSettingsBridge(setting);
    setFeedback(res.message);
  };

  const settingShortcuts = [
    { key: 'wifi', label: 'Wi-Fi', icon: Wifi },
    { key: 'bluetooth', label: 'Bluetooth', icon: Bluetooth },
    { key: 'location', label: 'Location', icon: MapPin },
    { key: 'sound', label: 'Sound', icon: Volume2 },
    { key: 'brightness', label: 'Brightness', icon: Sun },
    { key: 'battery', label: 'Battery', icon: Battery },
  ];

  const notifications = readNotificationsBridge();

  return (
    <div className="space-y-8 animate-vortex-fade-up">
      <div className="flex items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-2xl font-bold">{t.nav.device}</h1>
          <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1">
            {deviceStatus.isNativeAndroid ? t.status.nativeMode : t.status.browserMode}
          </p>
        </div>
        <button
          type="button"
          onClick={onRefreshDevice}
          className="min-h-[42px] px-4 rounded-xl border border-[#D4AF37]/25 hover:border-[#D4AF37] text-xs font-medium inline-flex items-center gap-2 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {/* Real Device Telemetry Grid */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#5C5548] dark:text-[#9E9686]">
          {t.sections.deviceTelemetry}
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div className="p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18">
            <div className="flex items-center justify-between text-xs text-[#5C5548] dark:text-[#9E9686] mb-2">
              <span>Battery</span>
              {deviceStatus.batteryCharging ? <BatteryCharging className="w-4 h-4 text-[#D4AF37]" /> : <Battery className="w-4 h-4 text-[#D4AF37]" />}
            </div>
            <div className="font-mono-num text-2xl font-bold">
              {deviceStatus.batteryLevel !== null ? `${deviceStatus.batteryLevel}%` : t.status.batteryUnknown}
            </div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1">
              {deviceStatus.batteryCharging === null
                ? deviceStatus.platform
                : deviceStatus.batteryCharging
                ? t.status.charging
                : t.status.onBattery}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18">
            <div className="flex items-center justify-between text-xs text-[#5C5548] dark:text-[#9E9686] mb-2">
              <span>Network</span>
              <Wifi className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="text-2xl font-bold">
              {deviceStatus.online ? t.status.online : t.status.offline}
            </div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1 font-mono-num">
              {deviceStatus.effectiveType || deviceStatus.networkType}
              {deviceStatus.downlinkMbps ? ` · ${deviceStatus.downlinkMbps} Mbps` : ''}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18">
            <div className="flex items-center justify-between text-xs text-[#5C5548] dark:text-[#9E9686] mb-2">
              <span>Storage</span>
              <HardDrive className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="font-mono-num text-2xl font-bold">
              {deviceStatus.storageQuotaGB !== null ? `${deviceStatus.storageQuotaGB} GB` : t.status.batteryUnknown}
            </div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1 font-mono-num">
              {deviceStatus.storageUsedGB !== null ? `${deviceStatus.storageUsedGB} GB used` : 'Estimate unavailable'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18">
            <div className="flex items-center justify-between text-xs text-[#5C5548] dark:text-[#9E9686] mb-2">
              <span>Device</span>
              <Smartphone className="w-4 h-4 text-[#D4AF37]" />
            </div>
            <div className="text-lg font-bold truncate">{deviceStatus.deviceModel}</div>
            <div className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-1">
              {deviceStatus.androidVersion ? `Android ${deviceStatus.androidVersion}` : deviceStatus.platform}
            </div>
          </div>
        </div>
      </section>

      {/* System Settings Shortcuts */}
      <section className="space-y-3">
        <h2 className="text-sm font-semibold text-[#5C5548] dark:text-[#9E9686]">
          {t.sections.systemShortcuts}
        </h2>
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {settingShortcuts.map((s) => {
            const Icon = s.icon;
            return (
              <button
                key={s.key}
                type="button"
                onClick={() => handleSetting(s.key)}
                className="min-h-[68px] p-3 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/15 hover:border-[#D4AF37]/50 flex flex-col items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Icon className="w-4 h-4 text-[#D4AF37]" />
                <span className="text-xs font-medium">{s.label}</span>
              </button>
            );
          })}
        </div>
        {feedback && (
          <p className="text-xs text-[#5C5548] dark:text-[#B8B0A0] pt-1">
            {feedback}
          </p>
        )}
      </section>

      {/* Productivity Manager */}
      <section className="space-y-4 pt-2 border-t border-[#D4AF37]/15">
        <h2 className="text-sm font-semibold text-[#5C5548] dark:text-[#9E9686]">
          {t.sections.productivity}
        </h2>

        <div className="flex flex-wrap gap-1.5 p-1 bg-[#F2EEE5] dark:bg-[#0F1219] rounded-xl border border-[#D4AF37]/15">
          {([
            ['reminders', t.sections.reminders, reminders.length],
            ['alarms', t.sections.alarms, alarms.length],
            ['notes', t.sections.notes, notes.length],
            ['tasks', t.sections.tasks, tasks.length],
            ['events', t.sections.events, events.length],
            ['notifications', t.sections.notifications, notifications.items.length],
          ] as const).map(([key, label, count]) => (
            <button
              key={key}
              type="button"
              onClick={() => setTab(key)}
              className={`min-h-[40px] px-3.5 rounded-lg text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                tab === key
                  ? 'bg-[#D4AF37] text-[#06070A] font-semibold'
                  : 'text-[#5C5548] dark:text-[#9E9686] hover:text-[#171614] dark:hover:text-[#F3EFE6]'
              }`}
            >
              {label} · <span className="font-mono-num">{count}</span>
            </button>
          ))}
        </div>

        {tab === 'reminders' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!remTitle.trim()) return;
                onAddReminder(remTitle.trim(), remTime.trim() || 'Today');
                setRemTitle('');
                setRemTime('');
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                value={remTitle}
                onChange={(e) => setRemTitle(e.target.value)}
                placeholder={t.placeholders.reminderTitle}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <input
                value={remTime}
                onChange={(e) => setRemTime(e.target.value)}
                placeholder={t.placeholders.reminderTime}
                className="sm:w-44 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#06070A] text-sm font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Plus className="w-4 h-4" />
                <span>{t.actions.addReminder}</span>
              </button>
            </form>

            {reminders.length === 0 ? (
              <p className="text-sm text-[#5C5548] dark:text-[#9E9686] py-4">{t.empty.noReminders}</p>
            ) : (
              <div className="divide-y divide-[#D4AF37]/15">
                {reminders.map((r) => (
                  <div key={r.id} className="flex items-center justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => onToggleReminder(r.id)}
                      className="flex items-center gap-3 text-start flex-1 cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          r.completed ? 'bg-[#D4AF37] border-[#D4AF37] text-[#06070A]' : 'border-[#D4AF37]/40'
                        }`}
                      >
                        {r.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <div>
                        <div className={`text-sm font-medium ${r.completed ? 'line-through opacity-50' : ''}`}>
                          {r.title}
                        </div>
                        <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">{r.datetime}</div>
                      </div>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteReminder(r.id)}
                      aria-label={t.actions.delete}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5C5548] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'alarms' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                onAddAlarm(alarmTime, alarmLabel.trim() || 'VORTEX Alarm');
                setAlarmLabel('');
              }}
              className="flex flex-col sm:flex-row gap-2"
            >
              <input
                type="time"
                value={alarmTime}
                onChange={(e) => setAlarmTime(e.target.value)}
                className="sm:w-36 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm font-mono-num"
              />
              <input
                value={alarmLabel}
                onChange={(e) => setAlarmLabel(e.target.value)}
                placeholder={t.placeholders.alarmLabel}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#06070A] text-sm font-semibold cursor-pointer"
              >
                {t.actions.addAlarm}
              </button>
            </form>

            {alarms.length === 0 ? (
              <p className="text-sm text-[#5C5548] dark:text-[#9E9686] py-4">{t.empty.noAlarms}</p>
            ) : (
              <div className="divide-y divide-[#D4AF37]/15">
                {alarms.map((a) => (
                  <div key={a.id} className="flex items-center justify-between gap-3 py-3">
                    <div>
                      <div className="font-mono-num text-xl font-bold">{a.time}</div>
                      <div className="text-xs text-[#5C5548] dark:text-[#9E9686]">
                        {a.label} · {a.nativeSynced ? 'Android synced' : 'Saved locally'}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => onToggleAlarm(a.id)}
                        className={`min-h-[38px] px-3 rounded-lg border text-xs font-medium cursor-pointer ${
                          a.enabled ? 'border-[#D4AF37] text-[#D4AF37]' : 'border-[#D4AF37]/20 text-[#5C5548]'
                        }`}
                      >
                        {a.enabled ? t.actions.enable : t.actions.disable}
                      </button>
                      <button
                        type="button"
                        onClick={() => onDeleteAlarm(a.id)}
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
        )}

        {tab === 'notes' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!noteTitle.trim() && !noteBody.trim()) return;
                onAddNote(noteTitle.trim() || 'Note', noteBody.trim());
                setNoteTitle('');
                setNoteBody('');
              }}
              className="space-y-2"
            >
              <input
                value={noteTitle}
                onChange={(e) => setNoteTitle(e.target.value)}
                placeholder={t.placeholders.noteTitle}
                className="w-full min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <div className="flex flex-col sm:flex-row gap-2">
                <input
                  value={noteBody}
                  onChange={(e) => setNoteBody(e.target.value)}
                  placeholder={t.placeholders.noteContent}
                  className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
                />
                <button
                  type="submit"
                  className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#06070A] text-sm font-semibold cursor-pointer"
                >
                  {t.actions.addNote}
                </button>
              </div>
            </form>

            {notes.length === 0 ? (
              <p className="text-sm text-[#5C5548] dark:text-[#9E9686] py-4">{t.empty.noNotes}</p>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                {notes.map((n) => (
                  <div key={n.id} className="p-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18 flex flex-col justify-between gap-2">
                    <div>
                      <div className="flex items-center gap-2 text-sm font-semibold">
                        <FileText className="w-3.5 h-3.5 text-[#D4AF37]" />
                        <span>{n.title}</span>
                      </div>
                      <p className="text-sm text-[#5C5548] dark:text-[#B8B0A0] mt-1.5 whitespace-pre-wrap">{n.content}</p>
                    </div>
                    <div className="flex items-center justify-between text-xs text-[#5C5548] dark:text-[#9E9686] pt-2">
                      <span className="font-mono-num">{new Date(n.updatedAt).toLocaleDateString()}</span>
                      <button type="button" onClick={() => onDeleteNote(n.id)} className="hover:text-red-500 cursor-pointer">
                        {t.actions.delete}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'tasks' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!taskTitle.trim()) return;
                onAddTask(taskTitle.trim());
                setTaskTitle('');
              }}
              className="flex gap-2"
            >
              <input
                value={taskTitle}
                onChange={(e) => setTaskTitle(e.target.value)}
                placeholder={t.placeholders.taskTitle}
                className="flex-1 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <button
                type="submit"
                className="min-h-[44px] px-5 rounded-xl bg-[#D4AF37] text-[#06070A] text-sm font-semibold cursor-pointer"
              >
                {t.actions.addTask}
              </button>
            </form>
            {tasks.length === 0 ? (
              <p className="text-sm text-[#5C5548] dark:text-[#9E9686] py-4">{t.empty.noTasks}</p>
            ) : (
              <div className="divide-y divide-[#D4AF37]/15">
                {tasks.map((tk) => (
                  <div key={tk.id} className="flex items-center justify-between gap-3 py-3">
                    <button
                      type="button"
                      onClick={() => onToggleTask(tk.id)}
                      className="flex items-center gap-3 text-start flex-1 cursor-pointer"
                    >
                      <span
                        className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 ${
                          tk.completed ? 'bg-[#D4AF37] border-[#D4AF37] text-[#06070A]' : 'border-[#D4AF37]/40'
                        }`}
                      >
                        {tk.completed && <Check className="w-3.5 h-3.5" />}
                      </span>
                      <span className={`text-sm ${tk.completed ? 'line-through opacity-50' : ''}`}>{tk.title}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeleteTask(tk.id)}
                      aria-label={t.actions.delete}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5C5548] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'events' && (
          <div className="space-y-3">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                if (!evTitle.trim() || !evDate.trim()) return;
                onAddEvent(evTitle.trim(), evDate.trim(), evTime.trim() || undefined, evLocation.trim() || undefined);
                setEvTitle('');
                setEvDate('');
                setEvTime('');
                setEvLocation('');
              }}
              className="grid grid-cols-1 sm:grid-cols-12 gap-2"
            >
              <input
                value={evTitle}
                onChange={(e) => setEvTitle(e.target.value)}
                placeholder="Event title"
                className="sm:col-span-4 min-h-[44px] px-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <input
                type="date"
                value={evDate}
                onChange={(e) => setEvDate(e.target.value)}
                className="sm:col-span-3 min-h-[44px] px-3 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm font-mono-num"
              />
              <input
                type="time"
                value={evTime}
                onChange={(e) => setEvTime(e.target.value)}
                className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm font-mono-num"
              />
              <input
                value={evLocation}
                onChange={(e) => setEvLocation(e.target.value)}
                placeholder="Location"
                className="sm:col-span-2 min-h-[44px] px-3 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-sm"
              />
              <button
                type="submit"
                className="sm:col-span-1 min-h-[44px] px-3 rounded-xl bg-[#D4AF37] text-[#06070A] text-sm font-semibold cursor-pointer"
                aria-label={t.actions.save}
              >
                <Plus className="w-4 h-4 mx-auto" />
              </button>
            </form>
            {events.length === 0 ? (
              <p className="text-sm text-[#5C5548] dark:text-[#9E9686] py-4">No scheduled events yet. Add one above or ask VORTEX.</p>
            ) : (
              <div className="divide-y divide-[#D4AF37]/15">
                {events.map((ev) => (
                  <div key={ev.id} className="flex items-center justify-between py-3 gap-3">
                    <div>
                      <div className="text-sm font-semibold">{ev.title}</div>
                      <div className="text-xs text-[#5C5548] dark:text-[#9E9686] font-mono-num">
                        {ev.date}{ev.time ? ` · ${ev.time}` : ''}{ev.location ? ` · ${ev.location}` : ''}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => onDeleteEvent(ev.id)}
                      aria-label={t.actions.delete}
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center text-[#5C5548] hover:text-red-500 cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {tab === 'notifications' && (
          <div className="space-y-3">
            {!notifications.authorized || notifications.items.length === 0 ? (
              <div className="p-4 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/18 flex items-start gap-3">
                <Bell className="w-4 h-4 text-[#D4AF37] shrink-0 mt-0.5" />
                <p className="text-sm text-[#5C5548] dark:text-[#B8B0A0]">{t.empty.noNotifications}</p>
              </div>
            ) : (
              <div className="divide-y divide-[#D4AF37]/15">
                {notifications.items.map((n) => (
                  <div key={n.id} className="py-3">
                    <div className="text-xs text-[#D4AF37]">{n.app}</div>
                    <div className="text-sm font-semibold">{n.title}</div>
                    <p className="text-xs text-[#5C5548] dark:text-[#B8B0A0]">{n.body}</p>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}
      </section>
    </div>
  );
};
