/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  AppWindow,
  Bookmark,
  Cpu,
  History,
  Home,
  Info,
  Lock,
  Menu,
  MessageSquare,
  Mic,
  Moon,
  Shield,
  Smartphone,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { I18N, isRtlLanguage, getBcp47Lang, LANGUAGE_META } from './lib/i18n';
import {
  initiatePhoneCallBridge,
  isNativeAndroid,
  launchApplication,
  openSystemSettingsBridge,
  prepareMessageBridge,
  readDeviceStatus,
  readNotificationsBridge,
  readPermissionsStatus,
  shareContentBridge,
  syncReminderNative,
  toggleWakeServiceNative,
} from './lib/deviceBridge';
import { runOfflineCommand } from './lib/offlineEngine';
import { DEFAULT_SETTINGS, storage } from './lib/storage';
import {
  containsWakePhrase,
  getSpeechRecognitionCtor,
  speakVortexText,
  stopAllSpeech,
  stripWakePhrase,
  transcribeRecordedAudio,
  type SpeechRecognitionLike,
} from './lib/voiceEngine';
import type { OrbState } from './components/VortexOrb';
import { SplashScreen } from './screens/SplashScreen';
import { OnboardingScreen } from './screens/OnboardingScreen';
import { DashboardScreen } from './screens/DashboardScreen';
import { VoiceAssistantScreen } from './screens/VoiceAssistantScreen';
import { ChatScreen } from './screens/ChatScreen';
import { DeviceControlScreen } from './screens/DeviceControlScreen';
import { AppLauncherScreen } from './screens/AppLauncherScreen';
import { HistoryScreen } from './screens/HistoryScreen';
import { MemoryScreen } from './screens/MemoryScreen';
import { PermissionsScreen } from './screens/PermissionsScreen';
import {
  AboutVortexScreen,
  AISettingsScreen,
  PrivacySecurityScreen,
  VoiceSettingsScreen,
} from './screens/SettingsScreens';
import type {
  DeviceStatus,
  MemoryCategory,
  VortexAlarm,
  VortexConversation,
  VortexEvent,
  VortexLanguage,
  VortexMemory,
  VortexMessage,
  VortexNote,
  VortexPermissions,
  VortexReminder,
  VortexScreen,
  VortexSettings,
  VortexTask,
  VortexToolCall,
} from './types/vortex';

const INITIAL_DEVICE: DeviceStatus = {
  isNativeAndroid: false,
  platform: 'Web Browser',
  online: typeof navigator !== 'undefined' ? navigator.onLine : true,
  batteryLevel: null,
  batteryCharging: null,
  batterySupported: false,
  networkType: 'Unknown',
  effectiveType: null,
  downlinkMbps: null,
  storageUsedGB: null,
  storageQuotaGB: null,
  deviceModel: 'Device',
  androidVersion: null,
  languageTag: 'ar-MA',
};

const INITIAL_PERMISSIONS: VortexPermissions = {
  microphone: 'prompt',
  notifications: 'prompt',
  geolocation: 'prompt',
  clipboard: 'prompt',
  batteryApi: 'unavailable',
  androidAccessibility: 'native_only',
  androidNotificationListener: 'native_only',
  androidForegroundVoice: 'native_only',
  androidPhoneCall: 'native_only',
  androidSms: 'native_only',
};

function makeId(prefix: string): string {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
}

export default function App() {
  const [settings, setSettings] = useState<VortexSettings>(() => storage.loadSettings());
  const [screen, setScreen] = useState<VortexScreen>('splash');
  const [drawerOpen, setDrawerOpen] = useState(false);

  const [conversations, setConversations] = useState<VortexConversation[]>(() => storage.loadConversations());
  const [activeConversationId, setActiveConversationId] = useState<string | null>(() => {
    const saved = storage.loadConversations();
    return saved[0]?.id ?? null;
  });

  const [memories, setMemories] = useState<VortexMemory[]>(() => storage.loadMemories());
  const [reminders, setReminders] = useState<VortexReminder[]>(() => storage.loadReminders());
  const [alarms, setAlarms] = useState<VortexAlarm[]>(() => storage.loadAlarms());
  const [notes, setNotes] = useState<VortexNote[]>(() => storage.loadNotes());
  const [tasks, setTasks] = useState<VortexTask[]>(() => storage.loadTasks());
  const [events, setEvents] = useState<VortexEvent[]>(() => storage.loadEvents());

  const [deviceStatus, setDeviceStatus] = useState<DeviceStatus>(INITIAL_DEVICE);
  const [permissions, setPermissions] = useState<VortexPermissions>(INITIAL_PERMISSIONS);
  const [aiConfigured, setAiConfigured] = useState<boolean | null>(null);

  // Voice & Orb state
  const [isListening, setIsListening] = useState(false);
  const [isThinking, setIsThinking] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [wakeServiceNotice, setWakeServiceNotice] = useState<string | null>(null);
  const [amplitude, setAmplitude] = useState(0);
  const [analyserNode, setAnalyserNode] = useState<AnalyserNode | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const audioCtxRef = useRef<AudioContext | null>(null);
  const micStreamRef = useRef<MediaStream | null>(null);
  const ampRafRef = useRef<number>(0);

  const t = I18N[settings.language];
  const rtl = isRtlLanguage(settings.language);
  const native = useMemo(() => isNativeAndroid(), []);

  // Sync theme, language, dir to <html>
  useEffect(() => {
    const root = document.documentElement;
    root.dir = rtl ? 'rtl' : 'ltr';
    root.lang = settings.language === 'darija' ? 'ar-MA' : settings.language;
    root.classList.toggle('dark', settings.theme === 'dark');
    storage.saveSettings(settings);
  }, [settings, rtl]);

  // Persist local collections
  useEffect(() => { storage.saveConversations(conversations); }, [conversations]);
  useEffect(() => { storage.saveMemories(memories); }, [memories]);
  useEffect(() => { storage.saveReminders(reminders); }, [reminders]);
  useEffect(() => { storage.saveAlarms(alarms); }, [alarms]);
  useEffect(() => { storage.saveNotes(notes); }, [notes]);
  useEffect(() => { storage.saveTasks(tasks); }, [tasks]);
  useEffect(() => { storage.saveEvents(events); }, [events]);

  const refreshDevice = useCallback(async () => {
    const status = await readDeviceStatus();
    setDeviceStatus(status);
  }, []);

  const refreshPermissions = useCallback(async () => {
    const perms = await readPermissionsStatus();
    setPermissions(perms);
  }, []);

  // Boot telemetry & server health check
  useEffect(() => {
    refreshDevice();
    refreshPermissions();

    fetch('/api/health')
      .then((r) => r.json())
      .then((d: { aiConfigured?: boolean }) => setAiConfigured(Boolean(d.aiConfigured)))
      .catch(() => setAiConfigured(false));

    const onOnline = () => refreshDevice();
    const onOffline = () => refreshDevice();
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [refreshDevice, refreshPermissions]);

  const updateSettings = useCallback((patch: Partial<VortexSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
    if (typeof patch.wakeWordEnabled === 'boolean') {
      const res = toggleWakeServiceNative(patch.wakeWordEnabled);
      setWakeServiceNotice(res.message);
    }
  }, []);

  const activeConversation = useMemo(
    () => conversations.find((c) => c.id === activeConversationId) ?? null,
    [conversations, activeConversationId]
  );

  const activeMessages = activeConversation?.messages ?? [];

  const lastAssistantReply = useMemo(() => {
    for (let i = activeMessages.length - 1; i >= 0; i--) {
      if (activeMessages[i].role === 'assistant') return activeMessages[i];
    }
    return null;
  }, [activeMessages]);

  const ensureConversation = useCallback(
    (initialTitle: string): string => {
      if (activeConversationId && conversations.some((c) => c.id === activeConversationId)) {
        return activeConversationId;
      }
      const newId = makeId('conv');
      const conv: VortexConversation = {
        id: newId,
        title: initialTitle.slice(0, 48) || 'VORTEX Chat',
        createdAt: Date.now(),
        updatedAt: Date.now(),
        language: settings.language,
        messages: [],
      };
      setConversations((prev) => [conv, ...prev]);
      setActiveConversationId(newId);
      return newId;
    },
    [activeConversationId, conversations, settings.language]
  );

  const appendMessage = useCallback((convId: string, msg: VortexMessage) => {
    setConversations((prev) =>
      prev.map((c) =>
        c.id === convId
          ? {
              ...c,
              updatedAt: Date.now(),
              title: c.messages.length === 0 && msg.role === 'user' ? msg.text.slice(0, 48) : c.title,
              messages: [...c.messages, msg],
            }
          : c
      )
    );
  }, []);

  const updateToolCallInState = useCallback(
    (convId: string, msgId: string, callId: string, patch: Partial<VortexToolCall>) => {
      setConversations((prev) =>
        prev.map((c) =>
          c.id !== convId
            ? c
            : {
                ...c,
                messages: c.messages.map((m) =>
                  m.id !== msgId
                    ? m
                    : {
                        ...m,
                        toolCalls: (m.toolCalls ?? []).map((tc) =>
                          tc.id === callId ? { ...tc, ...patch } : tc
                        ),
                      }
                ),
              }
        )
      );
    },
    []
  );

  const executeToolCall = useCallback(
    async (call: VortexToolCall): Promise<Partial<VortexToolCall>> => {
      const a = call.args;
      switch (call.name) {
        case 'open_application': {
          const res = launchApplication(String(a.appName || ''));
          return {
            status: res.success ? 'executed' : res.requiresNative ? 'requires_native' : 'failed',
            resultMessage: res.message,
            executedAt: Date.now(),
          };
        }
        case 'perform_navigation': {
          if (!isNativeAndroid() || !window.VortexAndroid) return { status: 'requires_native', resultMessage: 'This action requires the VORTEX Android APK.', executedAt: Date.now() };
          const out = JSON.parse(window.VortexAndroid.performNavigation(String(a.action || 'back'))) as { success?: boolean; message?: string };
          return { status: out.success ? 'executed' : 'requires_native', resultMessage: out.message || 'Navigation action unavailable.', executedAt: Date.now() };
        }
        case 'tap_visible_text': {
          if (!isNativeAndroid() || !window.VortexAndroid) return { status: 'requires_native', resultMessage: 'This action requires the VORTEX Android APK.', executedAt: Date.now() };
          const out = JSON.parse(window.VortexAndroid.tapText(String(a.label || ''))) as { success?: boolean; message?: string };
          return { status: out.success ? 'executed' : 'failed', resultMessage: out.message || 'Could not tap that visible control.', executedAt: Date.now() };
        }
        case 'type_into_focused_field': {
          if (!isNativeAndroid() || !window.VortexAndroid) return { status: 'requires_native', resultMessage: 'This action requires the VORTEX Android APK.', executedAt: Date.now() };
          const out = JSON.parse(window.VortexAndroid.typeFocusedText(String(a.text || ''))) as { success?: boolean; message?: string };
          return { status: out.success ? 'executed' : 'failed', resultMessage: out.message || 'Could not enter text in the focused field.', executedAt: Date.now() };
        }
        case 'scroll_screen': {
          if (!isNativeAndroid() || !window.VortexAndroid) return { status: 'requires_native', resultMessage: 'This action requires the VORTEX Android APK.', executedAt: Date.now() };
          const out = JSON.parse(window.VortexAndroid.scrollScreen(a.forward !== false)) as { success?: boolean; message?: string };
          return { status: out.success ? 'executed' : 'failed', resultMessage: out.message || 'Could not scroll this screen.', executedAt: Date.now() };
        }
        case 'get_battery_status': {
          const st = await readDeviceStatus();
          setDeviceStatus(st);
          return {
            status: st.batteryLevel !== null ? 'executed' : 'requires_native',
            resultMessage:
              st.batteryLevel !== null
                ? `Battery: ${st.batteryLevel}% (${st.batteryCharging ? 'Charging' : 'On battery'}).`
                : 'Battery level is not exposed by this browser. Available natively in the Android APK.',
            executedAt: Date.now(),
          };
        }
        case 'get_device_info': {
          const st = await readDeviceStatus();
          setDeviceStatus(st);
          return {
            status: 'executed',
            resultMessage: `${st.deviceModel} · ${st.platform} · ${st.online ? 'Online' : 'Offline'}${
              st.storageQuotaGB ? ` · Storage: ${st.storageUsedGB ?? 0}/${st.storageQuotaGB} GB` : ''
            }`,
            executedAt: Date.now(),
          };
        }
        case 'open_system_settings': {
          const res = openSystemSettingsBridge(String(a.setting || 'wifi'));
          return {
            status: res.success ? 'executed' : 'requires_native',
            resultMessage: res.message,
            executedAt: Date.now(),
          };
        }
        case 'create_reminder': {
          const title = String(a.title || 'Reminder');
          const datetime = String(a.datetime || 'Soon');
          const notesStr = typeof a.notes === 'string' ? a.notes : undefined;
          const rem: VortexReminder = {
            id: makeId('rem'),
            title,
            datetime,
            notes: notesStr,
            completed: false,
            createdAt: Date.now(),
          };
          setReminders((prev) => [rem, ...prev]);
          const synced = syncReminderNative(title, datetime, notesStr);
          return {
            status: 'executed',
            resultMessage: synced.requiresNative
              ? `Reminder saved locally: "${rem.title}" (${rem.datetime}).`
              : `Reminder saved & synced: "${rem.title}" (${rem.datetime}).`,
            executedAt: Date.now(),
          };
        }
        case 'set_alarm': {
          const time = String(a.time || '07:00');
          const label = String(a.label || 'VORTEX Alarm');
          let nativeSynced = false;
          if (isNativeAndroid() && window.VortexAndroid) {
            const [hh, mm] = time.split(':').map((n) => parseInt(n, 10) || 0);
            try {
              const out = JSON.parse(window.VortexAndroid.setAlarm(hh, mm, label)) as { success?: boolean };
              nativeSynced = Boolean(out.success);
            } catch {
              nativeSynced = false;
            }
          }
          setAlarms((prev) => [{ id: makeId('alm'), time, label, enabled: true, nativeSynced }, ...prev]);
          return {
            status: 'executed',
            resultMessage: nativeSynced
              ? `Alarm set on Android for ${time} (${label}).`
              : `Alarm saved locally in VORTEX for ${time} (${label}). Install the APK to sync with Android Clock.`,
            executedAt: Date.now(),
          };
        }
        case 'create_note': {
          const note: VortexNote = {
            id: makeId('note'),
            title: String(a.title || 'Note'),
            content: String(a.content || ''),
            updatedAt: Date.now(),
          };
          setNotes((prev) => [note, ...prev]);
          return {
            status: 'executed',
            resultMessage: `Note saved: "${note.title}".`,
            executedAt: Date.now(),
          };
        }
        case 'manage_task': {
          const action = String(a.action || 'list');
          if (action === 'add' && a.title) {
            const task: VortexTask = {
              id: makeId('task'),
              title: String(a.title),
              completed: false,
              createdAt: Date.now(),
            };
            setTasks((prev) => [task, ...prev]);
            return { status: 'executed', resultMessage: `Task added: "${task.title}".`, executedAt: Date.now() };
          }
          if (action === 'complete' && a.title) {
            const needle = String(a.title).toLowerCase();
            setTasks((prev) =>
              prev.map((tk) => (tk.title.toLowerCase().includes(needle) ? { ...tk, completed: true } : tk))
            );
            return { status: 'executed', resultMessage: `Marked matching task "${a.title}" complete.`, executedAt: Date.now() };
          }
          return {
            status: 'executed',
            resultMessage: `Current tasks: ${tasks.length} (${tasks.filter((tk) => !tk.completed).length} open).`,
            executedAt: Date.now(),
          };
        }
        case 'schedule_event': {
          const ev: VortexEvent = {
            id: makeId('ev'),
            title: String(a.title || 'Event'),
            date: String(a.date || 'Today'),
            time: typeof a.time === 'string' ? a.time : undefined,
            location: typeof a.location === 'string' ? a.location : undefined,
          };
          setEvents((prev) => [ev, ...prev]);
          return {
            status: 'executed',
            resultMessage: `Event saved: "${ev.title}" on ${ev.date}.`,
            executedAt: Date.now(),
          };
        }
        case 'prepare_message': {
          const channel = a.channel === 'sms' ? 'sms' : 'whatsapp';
          const res = prepareMessageBridge(channel, String(a.recipient || ''), String(a.body || ''));
          return {
            status: res.success ? 'executed' : res.requiresNative ? 'requires_native' : 'failed',
            resultMessage: res.message,
            executedAt: Date.now(),
          };
        }
        case 'initiate_phone_call': {
          const res = initiatePhoneCallBridge(String(a.contact || ''), typeof a.phoneNumber === 'string' ? a.phoneNumber : undefined);
          return {
            status: res.success ? 'executed' : res.requiresNative ? 'requires_native' : 'failed',
            resultMessage: res.message,
            executedAt: Date.now(),
          };
        }
        case 'share_content': {
          const res = await shareContentBridge(String(a.text || ''), typeof a.title === 'string' ? a.title : undefined);
          return {
            status: res.success ? 'executed' : 'failed',
            resultMessage: res.message,
            executedAt: Date.now(),
          };
        }
        case 'save_memory': {
          if (!settings.consentMemoryStorage) {
            return {
              status: 'cancelled',
              resultMessage: 'Memory storage consent is disabled in Privacy settings.',
            };
          }
          const mem: VortexMemory = {
            id: makeId('mem'),
            category: (['preference', 'contact', 'shortcut', 'habit', 'note'].includes(String(a.category))
              ? String(a.category)
              : 'preference') as MemoryCategory,
            key: String(a.key || 'Memory'),
            value: String(a.value || ''),
            approvedAt: Date.now(),
            enabled: true,
          };
          setMemories((prev) => [mem, ...prev]);
          return {
            status: 'executed',
            resultMessage: `Saved to memory: ${mem.key} → ${mem.value}.`,
            executedAt: Date.now(),
          };
        }
        case 'read_notifications': {
          const out = readNotificationsBridge();
          return {
            status: out.authorized ? 'executed' : 'requires_native',
            resultMessage: out.message,
            executedAt: Date.now(),
          };
        }
        default:
          return { status: 'failed', resultMessage: `Unsupported tool: ${call.name}` };
      }
    },
    [settings.consentMemoryStorage, tasks]
  );

  const speakReply = useCallback(
    (text: string) => {
      speakVortexText({
        text,
        language: settings.language,
        engine: settings.ttsEngine,
        voice: settings.ttsVoice,
        speed: settings.ttsSpeed,
        onStart: () => setIsSpeaking(true),
        onEnd: () => setIsSpeaking(false),
      });
    },
    [settings.language, settings.ttsEngine, settings.ttsSpeed, settings.ttsVoice]
  );

  const handleStopSpeaking = useCallback(() => {
    stopAllSpeech();
    setIsSpeaking(false);
  }, []);

  const handleSendMessage = useCallback(
    async (rawText: string) => {
      const text = rawText.trim();
      if (!text) return;

      handleStopSpeaking();
      const convId = ensureConversation(text);
      const userMsg: VortexMessage = {
        id: makeId('msg'),
        role: 'user',
        text,
        timestamp: Date.now(),
        language: settings.language,
      };
      appendMessage(convId, userMsg);

      // Wake phrase instant greeting
      if (
        ['hey vortex', 'hi vortex', 'vortex', 'آ vortex', 'يا فورتكس', 'هاي فورتكس'].includes(
          text.toLowerCase().replace(/[.,!?،]/g, '').trim()
        )
      ) {
        const wakeMsg: VortexMessage = {
          id: makeId('msg'),
          role: 'assistant',
          text: t.wakeReply,
          timestamp: Date.now(),
          language: settings.language,
        };
        appendMessage(convId, wakeMsg);
        if (settings.autoSpeak) speakReply(wakeMsg.text);
        return;
      }

      setIsThinking(true);
      try {
        const freshDevice = await readDeviceStatus();
        setDeviceStatus(freshDevice);

        if (!navigator.onLine) {
          if (!settings.offlineFallbackEnabled) {
            appendMessage(convId, {
              id: makeId('msg'),
              role: 'assistant',
              text: t.status.offline,
              timestamp: Date.now(),
              offline: true,
              error: true,
            });
            return;
          }
          const off = runOfflineCommand(text, settings.language, freshDevice);
          const offMsg: VortexMessage = {
            id: makeId('msg'),
            role: 'assistant',
            text: off.reply,
            timestamp: Date.now(),
            language: settings.language,
            toolCalls: off.toolCalls,
            offline: true,
          };
          appendMessage(convId, offMsg);
          for (const tc of off.toolCalls) {
            if (!tc.requiresConfirmation) {
              const out = await executeToolCall(tc);
              updateToolCallInState(convId, offMsg.id, tc.id, out);
            }
          }
          if (settings.autoSpeak) speakReply(off.reply);
          return;
        }

        const existingMessages =
          conversations.find((c) => c.id === convId)?.messages ?? [];
        const historyPayload = [...existingMessages, userMsg].map((m) => ({
          role: m.role,
          text: m.text,
        }));

        const res = await fetch('/api/assistant/chat', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            messages: historyPayload,
            language: settings.language,
            userName: settings.userName,
            memories: memories.filter((m) => m.enabled),
            deviceState: {
              online: freshDevice.online,
              batteryLevel: freshDevice.batteryLevel,
              batteryCharging: freshDevice.batteryCharging,
              networkType: freshDevice.networkType,
              storageQuotaGB: freshDevice.storageQuotaGB,
              deviceModel: freshDevice.deviceModel,
            },
            isNativeAndroid: freshDevice.isNativeAndroid,
            useGoogleSearch: settings.useGoogleSearch,
            reasoningDepth: settings.reasoningDepth,
            contextWindowSize: settings.contextWindowSize,
          }),
        });

        const data = (await res.json()) as {
          reply?: string;
          toolCalls?: Array<{ id: string; name: VortexToolCall['name']; args: Record<string, unknown>; requiresConfirmation: boolean }>;
          sources?: Array<{ url: string; title?: string }>;
          message?: string;
        };

        if (!res.ok) {
          appendMessage(convId, {
            id: makeId('msg'),
            role: 'assistant',
            text: data.message || `Server error (${res.status}).`,
            timestamp: Date.now(),
            error: true,
          });
          return;
        }

        const mappedCalls: VortexToolCall[] = (data.toolCalls ?? []).map((tc) => {
          const needsConfirm =
            tc.name === 'initiate_phone_call'
              ? settings.confirmCalls
              : tc.name === 'prepare_message'
              ? settings.confirmMessages
              : tc.name === 'save_memory'
              ? settings.confirmMemories
              : tc.requiresConfirmation;

          return {
            id: tc.id,
            name: tc.name,
            args: tc.args,
            requiresConfirmation: needsConfirm,
            status: needsConfirm ? 'pending_confirmation' : 'executed',
          };
        });

        const assistantMsg: VortexMessage = {
          id: makeId('msg'),
          role: 'assistant',
          text: data.reply || t.wakeReply,
          timestamp: Date.now(),
          language: settings.language,
          toolCalls: mappedCalls,
          sources: data.sources,
        };

        appendMessage(convId, assistantMsg);

        for (const tc of mappedCalls) {
          if (!tc.requiresConfirmation) {
            const out = await executeToolCall(tc);
            updateToolCallInState(convId, assistantMsg.id, tc.id, out);
          }
        }

        if (settings.autoSpeak && assistantMsg.text) {
          speakReply(assistantMsg.text);
        }
      } catch (err) {
        appendMessage(convId, {
          id: makeId('msg'),
          role: 'assistant',
          text: err instanceof Error ? err.message : 'Network error reaching VORTEX server.',
          timestamp: Date.now(),
          error: true,
        });
      } finally {
        setIsThinking(false);
      }
    },
    [
      appendMessage,
      conversations,
      ensureConversation,
      executeToolCall,
      handleStopSpeaking,
      memories,
      settings,
      speakReply,
      t.status.offline,
      t.wakeReply,
      updateToolCallInState,
    ]
  );

  // Stop microphone & audio analyzer cleanly
  const stopListening = useCallback(() => {
    setIsListening(false);
    setAmplitude(0);
    if (ampRafRef.current) {
      cancelAnimationFrame(ampRafRef.current);
      ampRafRef.current = 0;
    }
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch {
        // Ignore
      }
      recognitionRef.current = null;
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      try {
        mediaRecorderRef.current.stop();
      } catch {
        // Ignore
      }
      return; // Stream cleanup happens inside recorder.onstop after upload completes
    }
    if (micStreamRef.current) {
      micStreamRef.current.getTracks().forEach((tr) => tr.stop());
      micStreamRef.current = null;
    }
    if (audioCtxRef.current) {
      audioCtxRef.current.close().catch(() => {});
      audioCtxRef.current = null;
    }
    setAnalyserNode(null);
    if (native && window.VortexAndroid) {
      try {
        window.VortexAndroid.stopVoiceRecognition();
      } catch {
        // Ignore
      }
    }
  }, [native]);

  const startListening = useCallback(async () => {
    setVoiceError(null);
    handleStopSpeaking();
    setLiveTranscript('');

    let activeStream: MediaStream | null = null;
    // Start real Web Audio FFT amplitude meter for orb & waveform
    if (navigator.mediaDevices?.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
        activeStream = stream;
        micStreamRef.current = stream;
        const ctx = new AudioContext();
        audioCtxRef.current = ctx;
        const source = ctx.createMediaStreamSource(stream);
        const analyser = ctx.createAnalyser();
        analyser.fftSize = 256;
        source.connect(analyser);
        setAnalyserNode(analyser);

        const data = new Uint8Array(analyser.frequencyBinCount);
        const tick = () => {
          analyser.getByteFrequencyData(data);
          let sum = 0;
          for (let i = 0; i < data.length; i++) sum += data[i];
          setAmplitude(Math.min(1, sum / (data.length * 140)));
          ampRafRef.current = requestAnimationFrame(tick);
        };
        tick();
      } catch {
        setVoiceError('Microphone permission is required for voice input.');
        return;
      }
    }

    if (native && window.VortexAndroid) {
      setIsListening(true);
      window.onVortexVoiceResult = (transcript, isFinal) => {
        setLiveTranscript(transcript);
        if (isFinal && transcript.trim()) {
          stopListening();
          const cleaned = containsWakePhrase(transcript) ? stripWakePhrase(transcript) || transcript : transcript;
          handleSendMessage(cleaned.trim());
        }
      };
      window.onVortexVoiceError = (errorCode) => {
        setVoiceError(`Android speech recognition error (${errorCode}).`);
        stopListening();
      };
      window.VortexAndroid.startVoiceRecognition(getBcp47Lang(settings.language));
      return;
    }

    const SpeechCtor = getSpeechRecognitionCtor();
    if (!SpeechCtor) {
      // Fallback to real MediaRecorder + Gemini /api/assistant/transcribe when Web Speech API is unavailable
      if (activeStream && typeof MediaRecorder !== 'undefined') {
        try {
          audioChunksRef.current = [];
          const recorder = new MediaRecorder(activeStream);
          mediaRecorderRef.current = recorder;
          recorder.ondataavailable = (ev) => {
            if (ev.data.size > 0) audioChunksRef.current.push(ev.data);
          };
          recorder.onstop = async () => {
            const blob = new Blob(audioChunksRef.current, { type: recorder.mimeType || 'audio/webm' });
            mediaRecorderRef.current = null;
            if (micStreamRef.current) {
              micStreamRef.current.getTracks().forEach((tr) => tr.stop());
              micStreamRef.current = null;
            }
            if (audioCtxRef.current) {
              audioCtxRef.current.close().catch(() => {});
              audioCtxRef.current = null;
            }
            setAnalyserNode(null);
            if (blob.size > 0 && navigator.onLine) {
              setIsThinking(true);
              const res = await transcribeRecordedAudio(blob, settings.language);
              setIsThinking(false);
              if (res.transcript) {
                setLiveTranscript(res.transcript);
                handleSendMessage(res.transcript);
              } else if (res.error) {
                setVoiceError(res.error);
              }
            }
          };
          setIsListening(true);
          recorder.start();
          return;
        } catch {
          setVoiceError('Audio recording fallback failed in this browser.');
          stopListening();
          return;
        }
      }
      setVoiceError('Speech recognition is unavailable in this browser. Type your command below or install the Android APK.');
      stopListening();
      return;
    }

    try {
      const rec = new SpeechCtor();
      rec.lang = getBcp47Lang(settings.language);
      rec.continuous = settings.wakeWordEnabled;
      rec.interimResults = true;
      rec.maxAlternatives = 1;

      rec.onresult = (event) => {
        let finalStr = '';
        let interimStr = '';
        for (let i = 0; i < event.results.length; i++) {
          const item = event.results[i];
          if (item.isFinal) finalStr += item[0].transcript;
          else interimStr += item[0].transcript;
        }
        const combined = (finalStr || interimStr).trim();
        setLiveTranscript(combined);

        if (finalStr.trim()) {
          const spoken = finalStr.trim();
          if (settings.wakeWordEnabled) {
            if (!containsWakePhrase(spoken)) {
              // Ignore ambient speech without wake phrase when wake mode is enabled
              return;
            }
            const afterWake = stripWakePhrase(spoken);
            stopListening();
            handleSendMessage(afterWake || 'Hey VORTEX');
          } else {
            stopListening();
            handleSendMessage(spoken);
          }
        }
      };

      rec.onerror = (ev) => {
        if (ev.error !== 'no-speech' && ev.error !== 'aborted') {
          setVoiceError(`Voice recognition error: ${ev.error}`);
        }
        stopListening();
      };

      rec.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = rec;
      setIsListening(true);
      rec.start();
    } catch {
      setVoiceError('Could not start speech recognition.');
      stopListening();
    }
  }, [handleSendMessage, handleStopSpeaking, native, settings.language, settings.wakeWordEnabled, stopListening]);

  const handleToggleListening = useCallback(() => {
    if (isListening) stopListening();
    else startListening();
  }, [isListening, startListening, stopListening]);

  // Native wake word & permissions refresh hooks
  useEffect(() => {
    window.onVortexWakeDetected = () => {
      setScreen('voice');
      speakReply(t.wakeReply);
    };
    window.onVortexPermissionsChanged = () => {
      refreshPermissions();
    };
    return () => {
      delete window.onVortexWakeDetected;
      delete window.onVortexPermissionsChanged;
    };
  }, [refreshPermissions, speakReply, t.wakeReply]);

  const handleConfirmToolCall = useCallback(
    async (msgId: string, callId: string) => {
      if (!activeConversationId) return;
      const msg = activeMessages.find((m) => m.id === msgId);
      const call = msg?.toolCalls?.find((tc) => tc.id === callId);
      if (!call) return;
      const out = await executeToolCall(call);
      updateToolCallInState(activeConversationId, msgId, callId, out);
    },
    [activeConversationId, activeMessages, executeToolCall, updateToolCallInState]
  );

  const handleCancelToolCall = useCallback(
    (msgId: string, callId: string) => {
      if (!activeConversationId) return;
      updateToolCallInState(activeConversationId, msgId, callId, {
        status: 'cancelled',
        resultMessage: 'Cancelled by user.',
      });
    },
    [activeConversationId, updateToolCallInState]
  );

  const handleNewChat = useCallback(() => {
    const newId = makeId('conv');
    const conv: VortexConversation = {
      id: newId,
      title: t.actions.newChat,
      createdAt: Date.now(),
      updatedAt: Date.now(),
      language: settings.language,
      messages: [],
    };
    setConversations((prev) => [conv, ...prev]);
    setActiveConversationId(newId);
    setScreen('chat');
  }, [settings.language, t.actions.newChat]);

  const orbState: OrbState = !deviceStatus.online
    ? 'offline'
    : isListening
    ? 'listening'
    : isThinking
    ? 'thinking'
    : isSpeaking
    ? 'speaking'
    : 'idle';

  // Fullscreen entry screens
  if (screen === 'splash') {
    return (
      <SplashScreen
        language={settings.language}
        onEnter={() => setScreen(settings.onboardingComplete ? 'dashboard' : 'onboarding')}
      />
    );
  }

  if (screen === 'onboarding') {
    return (
      <OnboardingScreen
        settings={settings}
        onUpdateSettings={updateSettings}
        onComplete={() => {
          updateSettings({ onboardingComplete: true });
          setScreen('dashboard');
        }}
      />
    );
  }

  const navPrimary: Array<{ id: VortexScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'dashboard', label: t.nav.dashboard, icon: Home },
    { id: 'voice', label: t.nav.voice, icon: Mic },
    { id: 'chat', label: t.nav.chat, icon: MessageSquare },
    { id: 'device', label: t.nav.device, icon: Smartphone },
    { id: 'launcher', label: t.nav.launcher, icon: AppWindow },
  ];

  const navSecondary: Array<{ id: VortexScreen; label: string; icon: React.ComponentType<{ className?: string }> }> = [
    { id: 'history', label: t.nav.history, icon: History },
    { id: 'memory', label: t.nav.memory, icon: Bookmark },
    { id: 'permissions', label: t.nav.permissions, icon: Shield },
    { id: 'ai-settings', label: t.nav.aiSettings, icon: Cpu },
    { id: 'voice-settings', label: t.nav.voiceSettings, icon: Volume2 },
    { id: 'privacy', label: t.nav.privacy, icon: Lock },
    { id: 'about', label: t.nav.about, icon: Info },
  ];

  const allNav = [...navPrimary, ...navSecondary];

  const cycleLanguage = () => {
    const order: VortexLanguage[] = ['darija', 'ar', 'fr', 'en'];
    const idx = order.indexOf(settings.language);
    updateSettings({ language: order[(idx + 1) % order.length] });
  };

  return (
    <div className="min-h-screen w-full bg-[#FAF8F4] dark:bg-[#06070A] text-[#171614] dark:text-[#F3EFE6] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-e border-[#D4AF37]/15 bg-[#F2EEE5]/70 dark:bg-[#0A0C10] px-4 py-6 sticky top-0 h-screen overflow-y-auto">
        <button
          type="button"
          onClick={() => setScreen('dashboard')}
          className="flex items-center gap-3 px-2 mb-8 cursor-pointer"
        >
          <div className="w-9 h-9 rounded-full overflow-hidden border border-[#D4AF37]/50 shrink-0">
            <img
              src="/src/assets/images/vortex_orb_core_1798488071425.jpg"
              alt="VORTEX"
              referrerPolicy="no-referrer"
              className="w-full h-full object-cover"
            />
          </div>
          <span className="font-display font-bold tracking-[0.2em] text-lg vortex-gold-text">
            VORTEX
          </span>
        </button>

        <nav className="space-y-1 flex-1">
          {navPrimary.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`w-full min-h-[42px] px-3 rounded-xl flex items-center gap-3 text-sm font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37]/15 text-[#171614] dark:text-[#F5E1A4] border border-[#D4AF37]/30'
                    : 'text-[#5C5548] dark:text-[#9E9686] hover:text-[#171614] dark:hover:text-[#F3EFE6] border border-transparent'
                }`}
              >
                <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#D4AF37]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}

          <div className="my-4 border-t border-[#D4AF37]/15" />

          {navSecondary.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`w-full min-h-[38px] px-3 rounded-xl flex items-center gap-3 text-xs font-medium transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#D4AF37]/15 text-[#171614] dark:text-[#F5E1A4] border border-[#D4AF37]/25'
                    : 'text-[#5C5548] dark:text-[#9E9686] hover:text-[#171614] dark:hover:text-[#F3EFE6] border border-transparent'
                }`}
              >
                <Icon className={`w-3.5 h-3.5 shrink-0 ${active ? 'text-[#D4AF37]' : ''}`} />
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="pt-4 mt-4 border-t border-[#D4AF37]/15 flex items-center gap-2">
          <button
            type="button"
            onClick={cycleLanguage}
            className="flex-1 min-h-[40px] px-3 rounded-xl border border-[#D4AF37]/25 text-xs font-medium hover:border-[#D4AF37] cursor-pointer"
          >
            {LANGUAGE_META[settings.language].short}
          </button>
          <button
            type="button"
            onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
            aria-label="Toggle theme"
            className="min-h-[40px] min-w-[40px] rounded-xl border border-[#D4AF37]/25 flex items-center justify-center hover:border-[#D4AF37] cursor-pointer"
          >
            {settings.theme === 'dark' ? <Sun className="w-4 h-4 text-[#D4AF37]" /> : <Moon className="w-4 h-4 text-[#A67E1E]" />}
          </button>
        </div>
      </aside>

      {/* Main Content Area */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Compact Mobile Top Bar */}
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 flex items-center justify-between gap-4 border-b border-[#D4AF37]/15 bg-[#FAF8F4]/90 dark:bg-[#06070A]/90 backdrop-blur-md">
          <button
            type="button"
            onClick={() => setScreen('dashboard')}
            className="font-display font-bold tracking-[0.2em] text-base vortex-gold-text whitespace-nowrap shrink-0 cursor-pointer"
          >
            VORTEX
          </button>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={cycleLanguage}
              className="min-h-[36px] px-2.5 rounded-lg border border-[#D4AF37]/25 text-xs font-medium cursor-pointer"
            >
              {LANGUAGE_META[settings.language].short}
            </button>
            <button
              type="button"
              onClick={() => updateSettings({ theme: settings.theme === 'dark' ? 'light' : 'dark' })}
              aria-label="Toggle theme"
              className="min-h-[36px] min-w-[36px] rounded-lg border border-[#D4AF37]/25 flex items-center justify-center cursor-pointer"
            >
              {settings.theme === 'dark' ? <Sun className="w-4 h-4 text-[#D4AF37]" /> : <Moon className="w-4 h-4 text-[#A67E1E]" />}
            </button>
            <button
              type="button"
              onClick={() => setDrawerOpen(true)}
              aria-label={t.nav.more}
              className="min-h-[36px] min-w-[36px] rounded-lg border border-[#D4AF37]/25 flex items-center justify-center cursor-pointer"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>
        </header>

        <main className="flex-1 w-full max-w-6xl mx-auto px-4 sm:px-6 lg:px-10 py-6 pb-24 lg:pb-10">
          {screen === 'dashboard' && (
            <DashboardScreen
              language={settings.language}
              userName={settings.userName}
              orbState={orbState}
              amplitude={amplitude}
              analyser={analyserNode}
              deviceStatus={deviceStatus}
              messages={activeMessages}
              wakeWordActive={settings.wakeWordEnabled}
              onToggleListening={handleToggleListening}
              onStopSpeaking={handleStopSpeaking}
              onSendMessage={handleSendMessage}
              onNavigate={setScreen}
            />
          )}

          {screen === 'voice' && (
            <VoiceAssistantScreen
              language={settings.language}
              orbState={orbState}
              amplitude={amplitude}
              analyser={analyserNode}
              liveTranscript={liveTranscript}
              lastAssistantReply={lastAssistantReply}
              voiceError={voiceError}
              wakeServiceNotice={wakeServiceNotice}
              settings={settings}
              onToggleListening={handleToggleListening}
              onStopSpeaking={handleStopSpeaking}
              onUpdateSettings={updateSettings}
              onSpeakText={speakReply}
              onQuickPrompt={handleSendMessage}
            />
          )}

          {screen === 'chat' && (
            <ChatScreen
              language={settings.language}
              userName={settings.userName}
              messages={activeMessages}
              isThinking={isThinking}
              isListening={isListening}
              onSendMessage={handleSendMessage}
              onToggleListening={handleToggleListening}
              onNewChat={handleNewChat}
              onSpeakText={speakReply}
              onConfirmToolCall={handleConfirmToolCall}
              onCancelToolCall={handleCancelToolCall}
            />
          )}

          {screen === 'device' && (
            <DeviceControlScreen
              language={settings.language}
              deviceStatus={deviceStatus}
              reminders={reminders}
              alarms={alarms}
              notes={notes}
              tasks={tasks}
              events={events}
              onRefreshDevice={refreshDevice}
              onAddReminder={(title, datetime) =>
                setReminders((prev) => [{ id: makeId('rem'), title, datetime, completed: false, createdAt: Date.now() }, ...prev])
              }
              onToggleReminder={(id) =>
                setReminders((prev) => prev.map((r) => (r.id === id ? { ...r, completed: !r.completed } : r)))
              }
              onDeleteReminder={(id) => setReminders((prev) => prev.filter((r) => r.id !== id))}
              onAddAlarm={(time, label) => {
                let nativeSynced = false;
                if (isNativeAndroid() && window.VortexAndroid) {
                  const [hh, mm] = time.split(':').map((n) => parseInt(n, 10) || 0);
                  try {
                    const out = JSON.parse(window.VortexAndroid.setAlarm(hh, mm, label)) as { success?: boolean };
                    nativeSynced = Boolean(out.success);
                  } catch {
                    nativeSynced = false;
                  }
                }
                setAlarms((prev) => [{ id: makeId('alm'), time, label, enabled: true, nativeSynced }, ...prev]);
              }}
              onToggleAlarm={(id) =>
                setAlarms((prev) => prev.map((a) => (a.id === id ? { ...a, enabled: !a.enabled } : a)))
              }
              onDeleteAlarm={(id) => setAlarms((prev) => prev.filter((a) => a.id !== id))}
              onAddNote={(title, content) =>
                setNotes((prev) => [{ id: makeId('note'), title, content, updatedAt: Date.now() }, ...prev])
              }
              onDeleteNote={(id) => setNotes((prev) => prev.filter((n) => n.id !== id))}
              onAddTask={(title) =>
                setTasks((prev) => [{ id: makeId('task'), title, completed: false, createdAt: Date.now() }, ...prev])
              }
              onToggleTask={(id) =>
                setTasks((prev) => prev.map((tk) => (tk.id === id ? { ...tk, completed: !tk.completed } : tk)))
              }
              onDeleteTask={(id) => setTasks((prev) => prev.filter((tk) => tk.id !== id))}
              onAddEvent={(title, date, time, location) =>
                setEvents((prev) => [{ id: makeId('ev'), title, date, time, location }, ...prev])
              }
              onDeleteEvent={(id) => setEvents((prev) => prev.filter((ev) => ev.id !== id))}
            />
          )}

          {screen === 'launcher' && (
            <AppLauncherScreen language={settings.language} isNativeAndroid={native} />
          )}

          {screen === 'history' && (
            <HistoryScreen
              language={settings.language}
              conversations={conversations}
              activeConversationId={activeConversationId}
              onSelectConversation={(id) => {
                setActiveConversationId(id);
                setScreen('chat');
              }}
              onDeleteConversation={(id) => {
                setConversations((prev) => prev.filter((c) => c.id !== id));
                if (activeConversationId === id) setActiveConversationId(null);
              }}
              onClearHistory={() => {
                setConversations([]);
                setActiveConversationId(null);
              }}
            />
          )}

          {screen === 'memory' && (
            <MemoryScreen
              language={settings.language}
              memories={memories}
              consentEnabled={settings.consentMemoryStorage}
              onToggleConsent={(enabled) => updateSettings({ consentMemoryStorage: enabled })}
              onAddMemory={(category, key, value) =>
                setMemories((prev) => [{ id: makeId('mem'), category, key, value, approvedAt: Date.now(), enabled: true }, ...prev])
              }
              onToggleMemory={(id) =>
                setMemories((prev) => prev.map((m) => (m.id === id ? { ...m, enabled: !m.enabled } : m)))
              }
              onDeleteMemory={(id) => setMemories((prev) => prev.filter((m) => m.id !== id))}
              onClearMemories={() => setMemories([])}
            />
          )}

          {screen === 'permissions' && (
            <PermissionsScreen
              language={settings.language}
              permissions={permissions}
              isNativeAndroid={native}
              onRefresh={refreshPermissions}
            />
          )}

          {screen === 'ai-settings' && (
            <AISettingsScreen
              settings={settings}
              onUpdateSettings={updateSettings}
              aiConfigured={aiConfigured}
            />
          )}

          {screen === 'voice-settings' && (
            <VoiceSettingsScreen
              settings={settings}
              onUpdateSettings={updateSettings}
              wakeServiceNotice={wakeServiceNotice}
              onTestVoice={() => speakReply(t.greeting)}
            />
          )}

          {screen === 'privacy' && (
            <PrivacySecurityScreen
              settings={settings}
              onUpdateSettings={updateSettings}
              onExportAll={() => {
                const payload = storage.exportAllData();
                const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json' });
                const url = URL.createObjectURL(blob);
                const a = document.createElement('a');
                a.href = url;
                a.download = `vortex-backup-${Date.now()}.json`;
                a.click();
                URL.revokeObjectURL(url);
              }}
              onClearMemories={() => setMemories([])}
              onClearHistory={() => {
                setConversations([]);
                setActiveConversationId(null);
              }}
              onResetAll={() => {
                storage.clearAll();
                setSettings(DEFAULT_SETTINGS);
                setConversations([]);
                setActiveConversationId(null);
                setMemories([]);
                setReminders([]);
                setAlarms([]);
                setNotes([]);
                setTasks([]);
                setEvents([]);
                setScreen('onboarding');
              }}
            />
          )}

          {screen === 'about' && (
            <AboutVortexScreen
              settings={settings}
              onUpdateSettings={updateSettings}
              isNativeAndroid={native}
            />
          )}
        </main>

        {/* Mobile Fixed Bottom Navigation Bar (5 thumb destinations) */}
        <nav className="lg:hidden fixed bottom-0 left-0 right-0 z-40 h-16 pb-safe border-t border-[#D4AF37]/15 bg-[#FAF8F4]/92 dark:bg-[#06070A]/92 backdrop-blur-md grid grid-cols-5 items-center">
          {navPrimary.map((item) => {
            const Icon = item.icon;
            const active = screen === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setScreen(item.id)}
                className={`flex flex-col items-center justify-center min-h-[48px] transition-colors cursor-pointer ${
                  active ? 'text-[#D4AF37]' : 'text-[#5C5548] dark:text-[#9E9686]'
                }`}
              >
                <Icon className="w-5 h-5" />
                <span className="text-[10px] font-medium mt-1 truncate max-w-[64px]">{item.label}</span>
              </button>
            );
          })}
        </nav>
      </div>

      {/* Mobile Full Navigation Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            onClick={() => setDrawerOpen(false)}
          />
          <div className="relative z-10 w-72 max-w-[82vw] h-full bg-[#FAF8F4] dark:bg-[#0A0C10] border-e border-[#D4AF37]/20 p-5 flex flex-col overflow-y-auto">
            <div className="flex items-center justify-between mb-6">
              <span className="font-display font-bold tracking-[0.2em] text-lg vortex-gold-text">
                VORTEX
              </span>
              <button
                type="button"
                onClick={() => setDrawerOpen(false)}
                aria-label="Close menu"
                className="min-h-[40px] min-w-[40px] flex items-center justify-center cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>
            <div className="space-y-1">
              {allNav.map((item) => {
                const Icon = item.icon;
                const active = screen === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setScreen(item.id);
                      setDrawerOpen(false);
                    }}
                    className={`w-full min-h-[44px] px-3.5 rounded-xl flex items-center gap-3 text-sm font-medium cursor-pointer ${
                      active
                        ? 'bg-[#D4AF37]/15 text-[#D4AF37]'
                        : 'text-[#5C5548] dark:text-[#B8B0A0]'
                    }`}
                  >
                    <Icon className="w-4 h-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
