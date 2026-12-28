export type VortexLanguage = 'darija' | 'ar' | 'fr' | 'en';
export type VortexTheme = 'dark' | 'light';

export type VortexScreen =
  | 'splash'
  | 'onboarding'
  | 'dashboard'
  | 'voice'
  | 'chat'
  | 'device'
  | 'launcher'
  | 'history'
  | 'memory'
  | 'permissions'
  | 'ai-settings'
  | 'voice-settings'
  | 'privacy'
  | 'about';

export type ToolCallName =
  | 'open_application'
  | 'perform_navigation'
  | 'tap_visible_text'
  | 'type_into_focused_field'
  | 'scroll_screen'
  | 'get_battery_status'
  | 'get_device_info'
  | 'open_system_settings'
  | 'create_reminder'
  | 'set_alarm'
  | 'create_note'
  | 'manage_task'
  | 'schedule_event'
  | 'prepare_message'
  | 'initiate_phone_call'
  | 'share_content'
  | 'save_memory'
  | 'read_notifications';

export interface VortexToolCall {
  id: string;
  name: ToolCallName;
  args: Record<string, unknown>;
  requiresConfirmation: boolean;
  status: 'pending_confirmation' | 'executed' | 'failed' | 'cancelled' | 'requires_native';
  resultMessage?: string;
  executedAt?: number;
}

export interface SearchSource {
  title?: string;
  url: string;
}

export interface VortexMessage {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  timestamp: number;
  language?: VortexLanguage;
  toolCalls?: VortexToolCall[];
  sources?: SearchSource[];
  offline?: boolean;
  error?: boolean;
}

export interface VortexConversation {
  id: string;
  title: string;
  createdAt: number;
  updatedAt: number;
  language: VortexLanguage;
  messages: VortexMessage[];
}

export type MemoryCategory = 'preference' | 'contact' | 'shortcut' | 'habit' | 'note';

export interface VortexMemory {
  id: string;
  category: MemoryCategory;
  key: string;
  value: string;
  approvedAt: number;
  enabled: boolean;
}

export interface VortexReminder {
  id: string;
  title: string;
  datetime: string;
  notes?: string;
  completed: boolean;
  createdAt: number;
}

export interface VortexAlarm {
  id: string;
  time: string;
  label: string;
  enabled: boolean;
  nativeSynced: boolean;
}

export interface VortexNote {
  id: string;
  title: string;
  content: string;
  updatedAt: number;
}

export interface VortexTask {
  id: string;
  title: string;
  completed: boolean;
  createdAt: number;
}

export interface VortexEvent {
  id: string;
  title: string;
  date: string;
  time?: string;
  location?: string;
}

export interface VortexNotificationItem {
  id: string;
  app: string;
  title: string;
  body: string;
  timestamp: number;
}

export interface DeviceStatus {
  isNativeAndroid: boolean;
  platform: string;
  online: boolean;
  batteryLevel: number | null;
  batteryCharging: boolean | null;
  batterySupported: boolean;
  networkType: string;
  effectiveType: string | null;
  downlinkMbps: number | null;
  storageUsedGB: number | null;
  storageQuotaGB: number | null;
  deviceModel: string;
  androidVersion: string | null;
  languageTag: string;
}

export type PermissionState = 'granted' | 'denied' | 'prompt' | 'unavailable' | 'native_only';

export interface VortexPermissions {
  microphone: PermissionState;
  notifications: PermissionState;
  geolocation: PermissionState;
  clipboard: PermissionState;
  batteryApi: PermissionState;
  androidAccessibility: PermissionState;
  androidNotificationListener: PermissionState;
  androidForegroundVoice: PermissionState;
  androidPhoneCall: PermissionState;
  androidSms: PermissionState;
}

export type ReasoningDepth = 'minimal' | 'low' | 'medium' | 'high';
export type TtsVoiceName = 'Charon' | 'Kore' | 'Puck' | 'Fenrir' | 'Zephyr';

export interface VortexSettings {
  language: VortexLanguage;
  theme: VortexTheme;
  userName: string;
  onboardingComplete: boolean;
  useGoogleSearch: boolean;
  reasoningDepth: ReasoningDepth;
  confirmCalls: boolean;
  confirmMessages: boolean;
  confirmMemories: boolean;
  offlineFallbackEnabled: boolean;
  contextWindowSize: number;
  ttsEngine: 'gemini' | 'native';
  ttsVoice: TtsVoiceName;
  ttsSpeed: number;
  autoSpeak: boolean;
  wakeWordEnabled: boolean;
  consentMemoryStorage: boolean;
  consentVoiceProcessing: boolean;
}

export interface NativeAppDef {
  id: string;
  name: string;
  packageName: string;
  category: 'communication' | 'media' | 'navigation' | 'system' | 'productivity';
  webFallbackUrl?: string;
  deepLink?: string;
  descriptionKey: string;
}

export interface VortexAndroidBridge {
  isNativeAndroid: () => boolean;
  getBatteryStatus: () => string; // JSON { level, charging }
  getDeviceInfo: () => string; // JSON { model, manufacturer, androidVersion }
  getNetworkStatus: () => string; // JSON { online, type }
  openApp: (packageName: string) => string; // JSON { success, message }
  performNavigation: (action: string) => string;
  tapScreen: (x: number, y: number) => string;
  swipeScreen: (x1: number, y1: number, x2: number, y2: number, durationMs: number) => string;
  tapText: (label: string) => string;
  typeFocusedText: (value: string) => string;
  scrollScreen: (forward: boolean) => string;
  openSystemSettings: (setting: string) => string; // JSON { success, message }
  prepareWhatsAppMessage: (recipient: string, body: string) => string;
  prepareSms: (recipient: string, body: string) => string;
  initiatePhoneCall: (phoneNumber: string) => string;
  setAlarm: (hour: number, minute: number, label: string) => string;
  createReminder: (title: string, timestampMs: number, notes: string) => string;
  shareText: (title: string, text: string) => string;
  getNotifications: () => string; // JSON NotificationItem[]
  getPermissionStatus: () => string; // JSON map
  requestPermission: (permission: string) => void;
  startWakeService: () => string;
  stopWakeService: () => string;
  speak: (text: string, lang: string, rate: number) => void;
  stopSpeaking: () => void;
  startVoiceRecognition: (lang: string) => void;
  stopVoiceRecognition: () => void;
}

declare global {
  interface Window {
    VortexAndroid?: VortexAndroidBridge;
    onVortexVoiceResult?: (transcript: string, isFinal: boolean) => void;
    onVortexVoiceError?: (errorCode: number) => void;
    onVortexWakeDetected?: () => void;
    onVortexPermissionsChanged?: () => void;
  }
}
