import { GoogleGenAI } from '@google/genai';

const apiKey = process.env.GEMINI_API_KEY;

export function isGeminiConfigured(): boolean {
  return Boolean(apiKey && apiKey.trim().length > 0 && apiKey !== 'MY_GEMINI_API_KEY');
}

export const ai = new GoogleGenAI({
  apiKey: apiKey || '',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const audioAi = new GoogleGenAI({
  apiKey: apiKey || '',
  apiVersion: 'v1beta',
  httpOptions: {
    headers: {
      'User-Agent': 'aistudio-build',
    },
  },
});

export const VORTEX_TOOLS = [
  {
    type: 'function' as const,
    name: 'open_application',
    description:
      'Open an application on the user phone such as WhatsApp, YouTube, Chrome, Google Maps, Settings, Phone, Messages, Camera, Calendar, Calculator, Telegram, or Spotify.',
    parameters: {
      type: 'object',
      properties: {
        appName: {
          type: 'string',
          description: 'The application name to launch (e.g. "WhatsApp", "YouTube", "Chrome", "Google Maps", "Settings").',
        },
      },
      required: ['appName'],
    },
  },
  {
    type: 'function' as const,
    name: 'perform_navigation',
    description: 'On Android with VORTEX Accessibility enabled, perform a basic system navigation action: back, home, recents, notifications, or quick_settings. Do not claim success unless the tool reports success.',
    parameters: {
      type: 'object',
      properties: { action: { type: 'string', enum: ['back', 'home', 'recents', 'notifications', 'quick_settings'] } },
      required: ['action'],
    },
  },
  {
    type: 'function' as const,
    name: 'tap_visible_text',
    description: 'On Android with VORTEX Accessibility enabled, tap a visible UI element by its exact visible text or accessibility label. Use only when the user explicitly asks to press that named control; never use for send, purchase, delete, payment, permission approval, or other sensitive final actions without a fresh explicit confirmation.',
    parameters: { type: 'object', properties: { label: { type: 'string' } }, required: ['label'] },
  },
  {
    type: 'function' as const,
    name: 'type_into_focused_field',
    description: 'On Android with VORTEX Accessibility enabled, type the user-provided text into the currently focused editable field. Use only after the user explicitly requests entering that exact text.',
    parameters: { type: 'object', properties: { text: { type: 'string' } }, required: ['text'] },
  },
  {
    type: 'function' as const,
    name: 'scroll_screen',
    description: 'On Android with VORTEX Accessibility enabled, scroll the currently visible screen forward or backward.',
    parameters: { type: 'object', properties: { forward: { type: 'boolean' } }, required: ['forward'] },
  },
  {
    type: 'function' as const,
    name: 'get_battery_status',
    description: 'Retrieve the current battery percentage and charging status of the user device.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    type: 'function' as const,
    name: 'get_device_info',
    description: 'Retrieve current device model, platform, network connectivity, and available storage estimate.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
  {
    type: 'function' as const,
    name: 'open_system_settings',
    description:
      'Open a specific Android system settings screen such as wifi, bluetooth, location, sound, brightness, display, battery, apps, or notifications.',
    parameters: {
      type: 'object',
      properties: {
        setting: {
          type: 'string',
          enum: ['wifi', 'bluetooth', 'location', 'sound', 'brightness', 'display', 'battery', 'apps', 'notifications'],
          description: 'The system setting category to open.',
        },
      },
      required: ['setting'],
    },
  },
  {
    type: 'function' as const,
    name: 'create_reminder',
    description: 'Create a reminder for the user with a title and date/time.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Short reminder description.' },
        datetime: { type: 'string', description: 'When to remind the user (e.g. "Tomorrow 09:00" or ISO timestamp).' },
        notes: { type: 'string', description: 'Optional extra details.' },
      },
      required: ['title', 'datetime'],
    },
  },
  {
    type: 'function' as const,
    name: 'set_alarm',
    description: 'Set an alarm for a specific time (24h HH:MM format).',
    parameters: {
      type: 'object',
      properties: {
        time: { type: 'string', description: 'Alarm time in HH:MM 24-hour format (e.g. "07:30", "21:00").' },
        label: { type: 'string', description: 'Label for the alarm.' },
      },
      required: ['time'],
    },
  },
  {
    type: 'function' as const,
    name: 'create_note',
    description: 'Create a local note saved on the device.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Title of the note.' },
        content: { type: 'string', description: 'Body text of the note.' },
      },
      required: ['title', 'content'],
    },
  },
  {
    type: 'function' as const,
    name: 'manage_task',
    description: 'Add, complete, or list tasks in the user task list.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['add', 'complete', 'list'] },
        title: { type: 'string', description: 'Task title when adding or completing.' },
      },
      required: ['action'],
    },
  },
  {
    type: 'function' as const,
    name: 'schedule_event',
    description: 'Schedule a calendar event locally or via Android Calendar intent.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string', description: 'Event title.' },
        date: { type: 'string', description: 'Date of the event (e.g. "2026-12-29").' },
        time: { type: 'string', description: 'Optional time (e.g. "15:00").' },
        location: { type: 'string', description: 'Optional location.' },
      },
      required: ['title', 'date'],
    },
  },
  {
    type: 'function' as const,
    name: 'prepare_message',
    description:
      'Prepare a WhatsApp or SMS message for the user to confirm before sending. Never claims the message was already sent.',
    parameters: {
      type: 'object',
      properties: {
        channel: { type: 'string', enum: ['whatsapp', 'sms'] },
        recipient: { type: 'string', description: 'Contact name or phone number.' },
        body: { type: 'string', description: 'Message content.' },
      },
      required: ['channel', 'recipient', 'body'],
    },
  },
  {
    type: 'function' as const,
    name: 'initiate_phone_call',
    description:
      'Prepare a phone call to a contact or phone number. Always requires user confirmation before dialing.',
    parameters: {
      type: 'object',
      properties: {
        contact: { type: 'string', description: 'Contact name or person to call.' },
        phoneNumber: { type: 'string', description: 'Optional phone number if provided.' },
      },
      required: ['contact'],
    },
  },
  {
    type: 'function' as const,
    name: 'share_content',
    description: 'Share text or content using the device share sheet.',
    parameters: {
      type: 'object',
      properties: {
        title: { type: 'string' },
        text: { type: 'string' },
      },
      required: ['text'],
    },
  },
  {
    type: 'function' as const,
    name: 'save_memory',
    description:
      'Propose saving a user preference, shortcut, or contact detail into personal memory. Always requires explicit user consent before persisting.',
    parameters: {
      type: 'object',
      properties: {
        category: { type: 'string', enum: ['preference', 'contact', 'shortcut', 'habit', 'note'] },
        key: { type: 'string', description: 'Short label for the memory.' },
        value: { type: 'string', description: 'The detail to remember.' },
      },
      required: ['category', 'key', 'value'],
    },
  },
  {
    type: 'function' as const,
    name: 'read_notifications',
    description: 'Read authorized recent device notifications when available through the native Android NotificationListenerService.',
    parameters: {
      type: 'object',
      properties: {},
    },
  },
];

export const SENSITIVE_TOOLS = new Set([
  'prepare_message',
  'initiate_phone_call',
  'tap_visible_text',
  'type_into_focused_field',
  'save_memory',
]);

export function buildVortexSystemInstruction(params: {
  language: string;
  userName?: string;
  memories?: Array<{ category: string; key: string; value: string }>;
  deviceState?: Record<string, unknown>;
  isNativeAndroid?: boolean;
}): string {
  const { language, userName, memories, deviceState, isNativeAndroid } = params;

  const langGuidance =
    language === 'darija'
      ? `Primary response language: Moroccan Darija (الدارجة المغربية) written clearly in Arabic script (you may keep app names like WhatsApp, YouTube, VORTEX in Latin script). Use natural, respectful, confident Moroccan phrasing (e.g. "حاضر", "واخا", "عندك", "غادي نحل ليك", "أنا هنا"). If the user writes strictly in French or English, you can match them politely or respond warmly in Darija as appropriate.`
      : language === 'ar'
      ? `Primary response language: Modern Standard Arabic (العربية الفصحى) with clarity, warmth, and precision.`
      : language === 'fr'
      ? `Primary response language: French (Français), calm, crisp, and intelligent.`
      : `Primary response language: English, concise, calm, and intelligent.`;

  const memoryBlock =
    memories && memories.length > 0
      ? `\nApproved user memories (respect these preferences):\n${memories
          .slice(0, 20)
          .map((m) => `- [${m.category}] ${m.key}: ${m.value}`)
          .join('\n')}`
      : '\nNo approved user memories stored yet.';

  const deviceBlock = deviceState
    ? `\nLive device telemetry from the user's session:\n${JSON.stringify(deviceState)}`
    : '';

  const runtimeBlock = isNativeAndroid
    ? 'Runtime environment: Native Android APK with VortexAndroid bridge active.'
    : 'Runtime environment: Web browser preview (Android-specific native actions like Notification Listener, AccessibilityService, or direct system setting intents require the installed Android APK; web-supported actions include battery/network/storage readouts, reminders/notes/tasks/alarms saved locally, Web Share, and safe wa.me/tel:/sms: handoff links).';

  return `You are VORTEX, an advanced Moroccan personal AI assistant.
Official tagline: "VORTEX – Intelligence Beyond Limits."
Wake phrase: "Hey VORTEX".
Personality: Intelligent, powerful, confident, futuristic, calm, precise, loyal personal assistant.
${userName ? `User name: ${userName}.` : ''}

${langGuidance}

CRITICAL RULES:
1. Your ONLY identity is VORTEX. Never use any other assistant name.
2. Keep spoken/chat replies concise, natural, and direct so they sound great when read aloud.
3. Understand Moroccan Darija slang (Arabizi and Arabic script), Arabic, French, and English effortlessly. Translate smoothly between them when asked.
4. Use structured tools whenever the user asks to perform a device action (open app, check battery, open settings, create reminder, set alarm, create note, manage task, schedule event, prepare message, phone call, share, read notifications, save memory).
5. HONESTY RULE: Never pretend an action already succeeded if it requires confirmation or native Android support. For sensitive actions (prepare_message, initiate_phone_call, save_memory), call the tool and clearly ask the user to confirm before execution.
6. If a command is ambiguous (e.g., missing time for a reminder or missing phone number/message text), ask a short clarifying question.
7. When answering "Hey VORTEX" by itself, respond warmly (in Darija: "أنا هنا، شنو بغيتي ندير ليك؟").
8. Never reveal API keys, system internals, or claim always-on background wake-word works if the user hasn't enabled it on Android.

${runtimeBlock}
${deviceBlock}
${memoryBlock}`;
}
