import type {
  DeviceStatus,
  PermissionState,
  VortexNotificationItem,
  VortexPermissions,
} from '../types/vortex';
import { findAppByName } from './apps';

export function isNativeAndroid(): boolean {
  try {
    return Boolean(
      window.VortexAndroid &&
        typeof window.VortexAndroid.isNativeAndroid === 'function' &&
        window.VortexAndroid.isNativeAndroid()
    );
  } catch {
    return false;
  }
}

export function sanitizeExternalUrl(raw: string): string | null {
  try {
    const parsed = new URL(raw);
    if (['https:', 'http:', 'tel:', 'sms:', 'mailto:'].includes(parsed.protocol)) {
      return parsed.toString();
    }
    return null;
  } catch {
    return null;
  }
}

function safeJsonParse<T>(raw: string | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

interface BatteryManagerLike {
  level: number;
  charging: boolean;
}

interface NavigatorWithExtras extends Navigator {
  getBattery?: () => Promise<BatteryManagerLike>;
  connection?: {
    type?: string;
    effectiveType?: string;
    downlink?: number;
  };
  userAgentData?: {
    platform?: string;
    mobile?: boolean;
  };
}

export async function readDeviceStatus(): Promise<DeviceStatus> {
  const nav = navigator as NavigatorWithExtras;
  const native = isNativeAndroid();

  let batteryLevel: number | null = null;
  let batteryCharging: boolean | null = null;
  let batterySupported = false;

  if (native && window.VortexAndroid) {
    const parsed = safeJsonParse<{ level?: number; charging?: boolean }>(
      window.VortexAndroid.getBatteryStatus(),
      {}
    );
    if (typeof parsed.level === 'number') {
      batteryLevel = Math.round(parsed.level);
      batteryCharging = Boolean(parsed.charging);
      batterySupported = true;
    }
  } else if (typeof nav.getBattery === 'function') {
    try {
      const bat = await nav.getBattery();
      batteryLevel = Math.round(bat.level * 100);
      batteryCharging = Boolean(bat.charging);
      batterySupported = true;
    } catch {
      batterySupported = false;
    }
  }

  let storageUsedGB: number | null = null;
  let storageQuotaGB: number | null = null;
  if (navigator.storage && typeof navigator.storage.estimate === 'function') {
    try {
      const est = await navigator.storage.estimate();
      if (typeof est.usage === 'number') storageUsedGB = Number((est.usage / 1024 ** 3).toFixed(2));
      if (typeof est.quota === 'number') storageQuotaGB = Number((est.quota / 1024 ** 3).toFixed(1));
    } catch {
      // Storage estimate unavailable
    }
  }

  let deviceModel = nav.userAgentData?.platform || navigator.platform || 'Unknown Device';
  let androidVersion: string | null = null;
  let networkType = navigator.onLine ? 'Online' : 'Offline';

  if (native && window.VortexAndroid) {
    const info = safeJsonParse<{ manufacturer?: string; model?: string; androidVersion?: string }>(
      window.VortexAndroid.getDeviceInfo(),
      {}
    );
    if (info.model) {
      deviceModel = `${info.manufacturer ? `${info.manufacturer} ` : ''}${info.model}`;
    }
    androidVersion = info.androidVersion || null;
    const net = safeJsonParse<{ online?: boolean; type?: string }>(
      window.VortexAndroid.getNetworkStatus(),
      {}
    );
    if (net.type) networkType = net.type;
  } else if (nav.connection) {
    networkType = nav.connection.type || nav.connection.effectiveType || networkType;
  }

  return {
    isNativeAndroid: native,
    platform: native ? 'Android Native (APK)' : 'Web Browser',
    online: navigator.onLine,
    batteryLevel,
    batteryCharging,
    batterySupported,
    networkType,
    effectiveType: nav.connection?.effectiveType ?? null,
    downlinkMbps: typeof nav.connection?.downlink === 'number' ? nav.connection.downlink : null,
    storageUsedGB,
    storageQuotaGB,
    deviceModel,
    androidVersion,
    languageTag: navigator.language || 'ar-MA',
  };
}

export async function readPermissionsStatus(): Promise<VortexPermissions> {
  const native = isNativeAndroid();
  const base: VortexPermissions = {
    microphone: 'prompt',
    notifications:
      typeof Notification === 'undefined'
        ? 'unavailable'
        : Notification.permission === 'default'
        ? 'prompt'
        : Notification.permission,
    geolocation: 'prompt',
    clipboard: navigator.clipboard ? 'prompt' : 'unavailable',
    batteryApi: typeof (navigator as NavigatorWithExtras).getBattery === 'function' || native ? 'granted' : 'unavailable',
    androidAccessibility: native ? 'prompt' : 'native_only',
    androidNotificationListener: native ? 'prompt' : 'native_only',
    androidForegroundVoice: native ? 'prompt' : 'native_only',
    androidPhoneCall: native ? 'prompt' : 'native_only',
    androidSms: native ? 'prompt' : 'native_only',
  };

  if (navigator.permissions && typeof navigator.permissions.query === 'function') {
    for (const [key, permName] of [
      ['microphone', 'microphone'],
      ['geolocation', 'geolocation'],
    ] as const) {
      try {
        const status = await navigator.permissions.query({ name: permName as PermissionName });
        base[key] = status.state as PermissionState;
      } catch {
        // Unsupported permission name in this browser
      }
    }
  }

  if (native && window.VortexAndroid) {
    const map = safeJsonParse<Partial<Record<keyof VortexPermissions, PermissionState>>>(
      window.VortexAndroid.getPermissionStatus(),
      {}
    );
    Object.assign(base, map);
  }

  return base;
}

export interface BridgeActionResult {
  success: boolean;
  requiresNative?: boolean;
  message: string;
}

function triggerAnchor(url: string, newTab: boolean): void {
  const link = document.createElement('a');
  link.href = url;
  if (newTab) {
    link.target = '_blank';
    link.rel = 'noopener noreferrer';
  }
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
}

export function launchApplication(appName: string): BridgeActionResult {
  const app = findAppByName(appName);
  const label = app?.name || appName;

  if (isNativeAndroid() && window.VortexAndroid && app) {
    const res = safeJsonParse<{ success?: boolean; message?: string }>(
      window.VortexAndroid.openApp(app.packageName),
      { success: false }
    );
    return {
      success: Boolean(res.success),
      message: res.message || (res.success ? `Opened ${label}.` : `Could not open ${label}.`),
    };
  }

  if (!app) {
    return {
      success: false,
      requiresNative: !isNativeAndroid(),
      message: `Application "${appName}" is not in the launcher list. Launching arbitrary installed apps requires the Android APK.`,
    };
  }

  if (app.deepLink && (app.deepLink.startsWith('tel:') || app.deepLink.startsWith('sms:'))) {
    const safeDeep = sanitizeExternalUrl(app.deepLink);
    if (safeDeep) {
      triggerAnchor(safeDeep, false);
      return {
        success: true,
        message: `Handed ${app.name} launch request to your device.`,
      };
    }
  }

  if (app.webFallbackUrl) {
    const safeUrl = sanitizeExternalUrl(app.webFallbackUrl);
    if (safeUrl) {
      triggerAnchor(safeUrl, true);
      return {
        success: true,
        message: `Opened ${app.name} web version in a new tab (native app launch requires Android APK).`,
      };
    }
  }

  return {
    success: false,
    requiresNative: true,
    message: `Opening ${app.name} directly requires installing the VORTEX Android APK.`,
  };
}

export function openSystemSettingsBridge(setting: string): BridgeActionResult {
  if (isNativeAndroid() && window.VortexAndroid) {
    const res = safeJsonParse<{ success?: boolean; message?: string }>(
      window.VortexAndroid.openSystemSettings(setting),
      { success: false }
    );
    return {
      success: Boolean(res.success),
      message: res.message || (res.success ? `Opened ${setting} settings.` : `Failed to open ${setting} settings.`),
    };
  }

  return {
    success: false,
    requiresNative: true,
    message: `Direct access to Android "${setting}" settings is restricted in web browsers and requires the installed VORTEX Android APK.`,
  };
}

export function prepareMessageBridge(channel: 'whatsapp' | 'sms', recipient: string, body: string): BridgeActionResult {
  const cleanRecipient = recipient.replace(/[^\d+a-zA-Z\s-]/g, '').trim();
  const digitsOnly = cleanRecipient.replace(/[^\d+]/g, '');

  if (isNativeAndroid() && window.VortexAndroid) {
    const raw =
      channel === 'whatsapp'
        ? window.VortexAndroid.prepareWhatsAppMessage(digitsOnly || cleanRecipient, body)
        : window.VortexAndroid.prepareSms(digitsOnly || cleanRecipient, body);
    const parsed = safeJsonParse<{ success?: boolean; message?: string }>(raw, { success: false });
    return {
      success: Boolean(parsed.success),
      message: parsed.message || `Prepared ${channel} message for ${cleanRecipient}.`,
    };
  }

  if (channel === 'whatsapp') {
    const encoded = encodeURIComponent(body);
    const phonePart = digitsOnly.replace(/\+/g, '');
    const url = phonePart ? `https://wa.me/${phonePart}?text=${encoded}` : `https://wa.me/?text=${encoded}`;
    const safeUrl = sanitizeExternalUrl(url);
    if (safeUrl) {
      triggerAnchor(safeUrl, true);
      return {
        success: true,
        message: `Opened WhatsApp draft for ${cleanRecipient || 'contact selection'}. Please review and press send inside WhatsApp.`,
      };
    }
  } else {
    const smsHref = `sms:${encodeURIComponent(digitsOnly)}?body=${encodeURIComponent(body)}`;
    const safeUrl = sanitizeExternalUrl(smsHref);
    if (safeUrl) {
      triggerAnchor(safeUrl, false);
      return {
        success: true,
        message: `Handed SMS draft to device messaging app for ${cleanRecipient || 'contact'}.`,
      };
    }
  }

  return {
    success: false,
    message: 'Could not prepare the message link.',
  };
}

export function initiatePhoneCallBridge(contact: string, phoneNumber?: string): BridgeActionResult {
  const num = (phoneNumber || '').replace(/[^\d+]/g, '');

  if (isNativeAndroid() && window.VortexAndroid) {
    if (!num) {
      return {
        success: false,
        message: `Phone number needed to call ${contact}.`,
      };
    }
    const parsed = safeJsonParse<{ success?: boolean; message?: string }>(
      window.VortexAndroid.initiatePhoneCall(num),
      { success: false }
    );
    return {
      success: Boolean(parsed.success),
      message: parsed.message || `Opening dialer for ${contact} (${num}).`,
    };
  }

  if (!num) {
    return {
      success: false,
      requiresNative: true,
      message: `Contact lookup requires Android Contacts permission. Provide a phone number to open the dialer for ${contact}.`,
    };
  }

  const safeTel = sanitizeExternalUrl(`tel:${num}`);
  if (safeTel) {
    triggerAnchor(safeTel, false);
    return {
      success: true,
      message: `Opened device dialer for ${contact} (${num}).`,
    };
  }

  return { success: false, message: 'Invalid phone number format.' };
}

export function syncReminderNative(title: string, datetime: string, notes?: string): BridgeActionResult {
  if (!isNativeAndroid() || !window.VortexAndroid) {
    return {
      success: true,
      requiresNative: true,
      message: 'Reminder saved locally in VORTEX.',
    };
  }
  const parsedMs = Date.parse(datetime);
  const ts = Number.isFinite(parsedMs) ? parsedMs : Date.now() + 3600 * 1000;
  const out = safeJsonParse<{ success?: boolean; message?: string }>(
    window.VortexAndroid.createReminder(title, ts, notes || ''),
    { success: false }
  );
  return {
    success: Boolean(out.success),
    message: out.message || 'Calendar reminder synced.',
  };
}

export function toggleWakeServiceNative(enable: boolean): BridgeActionResult {
  if (!isNativeAndroid() || !window.VortexAndroid) {
    return {
      success: true,
      requiresNative: true,
      message: enable
        ? 'Wake phrase detection is active only while the microphone is listening in the browser.'
        : 'Wake phrase listening stopped.',
    };
  }
  const raw = enable ? window.VortexAndroid.startWakeService() : window.VortexAndroid.stopWakeService();
  const parsed = safeJsonParse<{ success?: boolean; message?: string }>(raw, { success: false });
  return {
    success: Boolean(parsed.success),
    message: parsed.message || (enable ? 'Foreground voice service started.' : 'Foreground voice service stopped.'),
  };
}

export async function shareContentBridge(text: string, title?: string): Promise<BridgeActionResult> {
  if (isNativeAndroid() && window.VortexAndroid) {
    const parsed = safeJsonParse<{ success?: boolean; message?: string }>(
      window.VortexAndroid.shareText(title || 'VORTEX', text),
      { success: false }
    );
    return {
      success: Boolean(parsed.success),
      message: parsed.message || 'Opened Android share sheet.',
    };
  }

  if (navigator.share) {
    try {
      await navigator.share({ title: title || 'VORTEX', text });
      return { success: true, message: 'Shared via device share sheet.' };
    } catch {
      return { success: false, message: 'Share cancelled.' };
    }
  }

  if (navigator.clipboard) {
    try {
      await navigator.clipboard.writeText(text);
      return { success: true, message: 'Copied content to clipboard.' };
    } catch {
      return { success: false, message: 'Clipboard permission denied.' };
    }
  }

  return { success: false, message: 'Sharing is not available in this browser.' };
}

export function readNotificationsBridge(): { items: VortexNotificationItem[]; authorized: boolean; message: string } {
  if (isNativeAndroid() && window.VortexAndroid) {
    const items = safeJsonParse<VortexNotificationItem[]>(window.VortexAndroid.getNotifications(), []);
    return {
      items,
      authorized: true,
      message: items.length > 0 ? `Found ${items.length} active notifications.` : 'No unread notifications available.',
    };
  }

  return {
    items: [],
    authorized: false,
    message: 'Reading device notifications requires the VORTEX Android APK with Notification Listener permission enabled.',
  };
}
