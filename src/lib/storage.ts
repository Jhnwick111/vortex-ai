import type {
  VortexAlarm,
  VortexConversation,
  VortexEvent,
  VortexMemory,
  VortexNote,
  VortexReminder,
  VortexSettings,
  VortexTask,
} from '../types/vortex';

const KEYS = {
  settings: 'vortex_settings_v1',
  conversations: 'vortex_conversations_v1',
  memories: 'vortex_memories_v1',
  reminders: 'vortex_reminders_v1',
  alarms: 'vortex_alarms_v1',
  notes: 'vortex_notes_v1',
  tasks: 'vortex_tasks_v1',
  events: 'vortex_events_v1',
} as const;

export const DEFAULT_SETTINGS: VortexSettings = {
  language: 'darija',
  theme: 'dark',
  userName: '',
  onboardingComplete: false,
  useGoogleSearch: false,
  reasoningDepth: 'minimal',
  confirmCalls: true,
  confirmMessages: true,
  confirmMemories: true,
  offlineFallbackEnabled: true,
  contextWindowSize: 10,
  ttsEngine: 'gemini',
  ttsVoice: 'Charon',
  ttsSpeed: 1.0,
  autoSpeak: true,
  wakeWordEnabled: false,
  consentMemoryStorage: true,
  consentVoiceProcessing: true,
};

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

function saveJson<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {
    // Storage quota or private mode
  }
}

export const storage = {
  loadSettings: (): VortexSettings => ({ ...DEFAULT_SETTINGS, ...loadJson<Partial<VortexSettings>>(KEYS.settings, {}) }),
  saveSettings: (s: VortexSettings) => saveJson(KEYS.settings, s),

  loadConversations: (): VortexConversation[] => loadJson(KEYS.conversations, []),
  saveConversations: (c: VortexConversation[]) => saveJson(KEYS.conversations, c),

  loadMemories: (): VortexMemory[] => loadJson(KEYS.memories, []),
  saveMemories: (m: VortexMemory[]) => saveJson(KEYS.memories, m),

  loadReminders: (): VortexReminder[] => loadJson(KEYS.reminders, []),
  saveReminders: (r: VortexReminder[]) => saveJson(KEYS.reminders, r),

  loadAlarms: (): VortexAlarm[] => loadJson(KEYS.alarms, []),
  saveAlarms: (a: VortexAlarm[]) => saveJson(KEYS.alarms, a),

  loadNotes: (): VortexNote[] => loadJson(KEYS.notes, []),
  saveNotes: (n: VortexNote[]) => saveJson(KEYS.notes, n),

  loadTasks: (): VortexTask[] => loadJson(KEYS.tasks, []),
  saveTasks: (t: VortexTask[]) => saveJson(KEYS.tasks, t),

  loadEvents: (): VortexEvent[] => loadJson(KEYS.events, []),
  saveEvents: (e: VortexEvent[]) => saveJson(KEYS.events, e),

  clearKey: (key: keyof typeof KEYS) => {
    try {
      localStorage.removeItem(KEYS[key]);
    } catch {
      // Ignore
    }
  },

  clearAll: () => {
    Object.values(KEYS).forEach((k) => {
      try {
        localStorage.removeItem(k);
      } catch {
        // Ignore
      }
    });
  },

  exportAllData: () => ({
    exportedAt: new Date().toISOString(),
    app: 'VORTEX',
    settings: storage.loadSettings(),
    conversations: storage.loadConversations(),
    memories: storage.loadMemories(),
    reminders: storage.loadReminders(),
    alarms: storage.loadAlarms(),
    notes: storage.loadNotes(),
    tasks: storage.loadTasks(),
    events: storage.loadEvents(),
  }),
};
