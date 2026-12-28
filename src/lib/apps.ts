import type { NativeAppDef } from '../types/vortex';

export const ANDROID_APPS: NativeAppDef[] = [
  {
    id: 'whatsapp',
    name: 'WhatsApp',
    packageName: 'com.whatsapp',
    category: 'communication',
    webFallbackUrl: 'https://web.whatsapp.com/',
    deepLink: 'whatsapp://send',
    descriptionKey: 'Messaging & calls',
  },
  {
    id: 'youtube',
    name: 'YouTube',
    packageName: 'com.google.android.youtube',
    category: 'media',
    webFallbackUrl: 'https://www.youtube.com/',
    descriptionKey: 'Video & music',
  },
  {
    id: 'chrome',
    name: 'Chrome',
    packageName: 'com.android.chrome',
    category: 'navigation',
    webFallbackUrl: 'https://www.google.com/',
    descriptionKey: 'Web browser',
  },
  {
    id: 'maps',
    name: 'Google Maps',
    packageName: 'com.google.android.apps.maps',
    category: 'navigation',
    webFallbackUrl: 'https://maps.google.com/',
    descriptionKey: 'Directions & places',
  },
  {
    id: 'settings',
    name: 'Settings',
    packageName: 'com.android.settings',
    category: 'system',
    descriptionKey: 'System settings (APK)',
  },
  {
    id: 'phone',
    name: 'Phone',
    packageName: 'com.android.dialer',
    category: 'communication',
    deepLink: 'tel:',
    descriptionKey: 'Dialer & calls',
  },
  {
    id: 'messages',
    name: 'Messages',
    packageName: 'com.google.android.apps.messaging',
    category: 'communication',
    deepLink: 'sms:',
    descriptionKey: 'SMS & MMS',
  },
  {
    id: 'camera',
    name: 'Camera',
    packageName: 'com.android.camera',
    category: 'media',
    descriptionKey: 'Photo & video (APK)',
  },
  {
    id: 'calendar',
    name: 'Calendar',
    packageName: 'com.google.android.calendar',
    category: 'productivity',
    webFallbackUrl: 'https://calendar.google.com/',
    descriptionKey: 'Events & schedule',
  },
  {
    id: 'calculator',
    name: 'Calculator',
    packageName: 'com.google.android.calculator',
    category: 'productivity',
    descriptionKey: 'Quick math (APK)',
  },
  {
    id: 'telegram',
    name: 'Telegram',
    packageName: 'org.telegram.messenger',
    category: 'communication',
    webFallbackUrl: 'https://web.telegram.org/',
    descriptionKey: 'Cloud messaging',
  },
  {
    id: 'spotify',
    name: 'Spotify',
    packageName: 'com.spotify.music',
    category: 'media',
    webFallbackUrl: 'https://open.spotify.com/',
    descriptionKey: 'Music & podcasts',
  },
];

export function findAppByName(query: string): NativeAppDef | undefined {
  const normalized = query.trim().toLowerCase();
  const aliases: Record<string, string> = {
    'واتساب': 'whatsapp',
    'واتس': 'whatsapp',
    'whats': 'whatsapp',
    'يوتيوب': 'youtube',
    'كروم': 'chrome',
    'خرائط': 'maps',
    'maps': 'maps',
    'google maps': 'maps',
    'الإعدادات': 'settings',
    'الاعدادات': 'settings',
    'اعدادات': 'settings',
    'paramètres': 'settings',
    'parametres': 'settings',
    'الهاتف': 'phone',
    'تيليفون': 'phone',
    'تلفون': 'phone',
    'téléphone': 'phone',
    'الرسائل': 'messages',
    'sms': 'messages',
    'كاميرا': 'camera',
    'الكاميرا': 'camera',
    'caméra': 'camera',
    'التقويم': 'calendar',
    'calendrier': 'calendar',
    'آلة حاسبة': 'calculator',
    'calculatrice': 'calculator',
    'تلغرام': 'telegram',
    'سبوتيفاي': 'spotify',
  };

  const aliasId = aliases[normalized];
  if (aliasId) return ANDROID_APPS.find((a) => a.id === aliasId);

  return ANDROID_APPS.find(
    (app) =>
      app.id === normalized ||
      app.name.toLowerCase() === normalized ||
      app.name.toLowerCase().includes(normalized) ||
      normalized.includes(app.id)
  );
}
