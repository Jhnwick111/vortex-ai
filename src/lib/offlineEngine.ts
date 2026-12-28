import type { DeviceStatus, VortexLanguage, VortexToolCall } from '../types/vortex';

export interface OfflineResponse {
  reply: string;
  toolCalls: VortexToolCall[];
}

function makeCall(
  name: VortexToolCall['name'],
  args: Record<string, unknown>,
  requiresConfirmation = false
): VortexToolCall {
  return {
    id: `offline_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    args,
    requiresConfirmation,
    status: requiresConfirmation ? 'pending_confirmation' : 'executed',
  };
}

export function runOfflineCommand(
  input: string,
  language: VortexLanguage,
  device: DeviceStatus
): OfflineResponse {
  const q = input.trim().toLowerCase();

  // Wake phrase check
  if (q === 'hey vortex' || q === 'vortex' || q === 'آ vortex' || q === 'هاي فورتكس' || q === 'فورتكس') {
    const reply =
      language === 'darija'
        ? 'أنا هنا، شنو بغيتي ندير ليك؟'
        : language === 'ar'
        ? 'أنا هنا، ماذا تريد أن أفعل لك؟'
        : language === 'fr'
        ? 'Je suis là. Que voulez-vous que je fasse ?'
        : 'I am here. What would you like me to do?';
    return { reply, toolCalls: [] };
  }

  // Battery check
  if (
    q.includes('بطارية') ||
    q.includes('البطارية') ||
    q.includes('batterie') ||
    q.includes('battery') ||
    q.includes('charge') ||
    q.includes('bat')
  ) {
    const hasBat = device.batteryLevel !== null;
    const reply = hasBat
      ? language === 'darija'
        ? `عندك ${device.batteryLevel}% ديال البطارية${device.batteryCharging ? ' وراها كتشارجا.' : '.'}`
        : language === 'ar'
        ? `نسبة البطارية لديك ${device.batteryLevel}%${device.batteryCharging ? ' وهي قيد الشحن.' : '.'}`
        : language === 'fr'
        ? `Votre batterie est à ${device.batteryLevel}%${device.batteryCharging ? ' et en charge.' : '.'}`
        : `Your battery is at ${device.batteryLevel}%${device.batteryCharging ? ' and charging.' : '.'}`
      : language === 'darija'
      ? 'البطارية ما متاحاش فهاد المتصفح. جرب تطبيق أندرويد APK.'
      : language === 'ar'
      ? 'معلومات البطارية غير متاحة في هذا المتصفح.'
      : language === 'fr'
      ? 'Le niveau de batterie n’est pas exposé par ce navigateur.'
      : 'Battery status is not exposed by this browser.';
    return {
      reply,
      toolCalls: [makeCall('get_battery_status', {})],
    };
  }

  // Open WhatsApp / YouTube / Chrome / Maps / Settings
  const appMatches: Array<[string[], string]> = [
    [['whatsapp', 'واتساب', 'واتس'], 'WhatsApp'],
    [['youtube', 'يوتيوب'], 'YouTube'],
    [['chrome', 'كروم'], 'Chrome'],
    [['maps', 'خرائط'], 'Google Maps'],
    [['settings', 'إعدادات', 'اعدادات', 'paramètres', 'parametres'], 'Settings'],
    [['telegram', 'تلغرام'], 'Telegram'],
    [['spotify', 'سبوتيفاي'], 'Spotify'],
  ];

  const isOpenVerb =
    q.includes('حل') ||
    q.includes('افتح') ||
    q.includes('open') ||
    q.includes('ouvre') ||
    q.includes('ouvrir') ||
    q.includes('7el') ||
    q.includes('7l') ||
    q.includes('launch');

  if (isOpenVerb) {
    for (const [keywords, appName] of appMatches) {
      if (keywords.some((k) => q.includes(k))) {
        const reply =
          language === 'darija'
            ? `حاضر، غادي نحاول نحل ليك ${appName}.`
            : language === 'ar'
            ? `حاضر، جاري فتح ${appName}.`
            : language === 'fr'
            ? `D’accord, tentative d’ouverture de ${appName}.`
            : `Opening ${appName}.`;
        return {
          reply,
          toolCalls: [makeCall('open_application', { appName })],
        };
      }
    }
  }

  // Device info
  if (q.includes('جهاز') || q.includes('device') || q.includes('appareil') || q.includes('stockage') || q.includes('storage')) {
    const reply =
      language === 'darija'
        ? `نتا خدام على ${device.deviceModel}. الحالة: ${device.online ? 'متصل' : 'غير متصل'}.`
        : language === 'ar'
        ? `تعمل الآن على ${device.deviceModel}. الاتصال: ${device.online ? 'متصل' : 'غير متصل'}.`
        : language === 'fr'
        ? `Appareil : ${device.deviceModel}. Statut : ${device.online ? 'en ligne' : 'hors ligne'}.`
        : `Device: ${device.deviceModel}. Status: ${device.online ? 'online' : 'offline'}.`;
    return {
      reply,
      toolCalls: [makeCall('get_device_info', {})],
    };
  }

  // Fallback honest offline message
  const fallback =
    language === 'darija'
      ? 'دابا راك غير متصل بالإنترنت. نقدر نقرا البطارية، معلومات الجهاز، ولا نحل ليك التطبيقات المدعومة محلياً.'
      : language === 'ar'
      ? 'أنت غير متصل حالياً بالإنترنت. يمكنني فحص البطارية ومعلومات الجهاز أو فتح التطبيقات المدعومة محلياً.'
      : language === 'fr'
      ? 'Vous êtes hors ligne. Je peux vérifier la batterie, les infos appareil ou ouvrir les applications locales.'
      : 'You are currently offline. I can still check battery, device info, or open supported apps locally.';
  return { reply: fallback, toolCalls: [] };
}
