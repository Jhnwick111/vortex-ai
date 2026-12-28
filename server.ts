import 'dotenv/config';
import express, { type Request, type Response } from 'express';
import fs from 'node:fs';
import path from 'node:path';
import { createServer as createViteServer } from 'vite';
import {
  ai,
  audioAi,
  buildVortexSystemInstruction,
  isGeminiConfigured,
  SENSITIVE_TOOLS,
  VORTEX_TOOLS,
} from './server/gemini.ts';

const PORT = Number(process.env.PORT) || 3000;
const ALLOWED_LANGS = new Set(['darija', 'ar', 'fr', 'en']);
const ALLOWED_VOICES = new Set(['Charon', 'Kore', 'Puck', 'Fenrir', 'Zephyr']);
const ALLOWED_DEPTHS = new Set(['minimal', 'low', 'medium', 'high']);

const VOICE_LANG_MAP: Record<string, string> = {
  darija: 'ar-MA',
  ar: 'ar-SA',
  fr: 'fr-FR',
  en: 'en-US',
};

function formatLocalizedToolReply(
  language: string,
  call: { name: string; args: Record<string, unknown> },
  deviceState?: Record<string, unknown>
): string {
  const a = call.args || {};

  if (call.name === 'get_battery_status') {
    const level = typeof deviceState?.batteryLevel === 'number' ? deviceState.batteryLevel : null;
    const charging = Boolean(deviceState?.batteryCharging);
    if (level !== null) {
      if (language === 'darija') return `عندك ${level}% ديال البطارية${charging ? ' وراها كتشارجا.' : '.'}`;
      if (language === 'ar') return `نسبة البطارية لديك ${level}%${charging ? ' وهي قيد الشحن.' : '.'}`;
      if (language === 'fr') return `Votre batterie est à ${level}%${charging ? ' et en charge.' : '.'}`;
      return `Your battery is at ${level}%${charging ? ' and charging.' : '.'}`;
    }
    if (language === 'darija') return 'معلومات البطارية ما متاحاش فهاد المتصفح. جرب تطبيق أندرويد APK.';
    if (language === 'ar') return 'معلومات البطارية غير متاحة في هذا المتصفح.';
    if (language === 'fr') return 'Le niveau de batterie n’est pas disponible sur ce navigateur.';
    return 'Battery status is not exposed by this browser.';
  }

  if (call.name === 'get_device_info') {
    const model = String(deviceState?.deviceModel || 'Device');
    const online = deviceState?.online !== false;
    if (language === 'darija') return `نتا خدام على ${model} والحالة ${online ? 'متصل' : 'غير متصل'}.`;
    if (language === 'ar') return `أنت تعمل على ${model} والحالة ${online ? 'متصل' : 'غير متصل'}.`;
    if (language === 'fr') return `Appareil : ${model}, statut ${online ? 'en ligne' : 'hors ligne'}.`;
    return `Running on ${model}, status ${online ? 'online' : 'offline'}.`;
  }

  if (call.name === 'open_application') {
    const app = String(a.appName || 'app');
    if (language === 'darija') return `حاضر، غادي نحل ليك ${app}.`;
    if (language === 'ar') return `حاضر، سأفتح لك ${app}.`;
    if (language === 'fr') return `D’accord, j’ouvre ${app}.`;
    return `Opening ${app}.`;
  }

  if (call.name === 'open_system_settings') {
    const setting = String(a.setting || 'settings');
    if (language === 'darija') return `حاضر، غادي نحاول نحل إعدادات ${setting}.`;
    if (language === 'ar') return `حاضر، سأفتح إعدادات ${setting}.`;
    if (language === 'fr') return `Tentative d’ouverture des paramètres ${setting}.`;
    return `Trying to open ${setting} settings.`;
  }

  if (call.name === 'initiate_phone_call') {
    const contact = String(a.contact || a.phoneNumber || '');
    if (language === 'darija') return contact ? `واخا، واش نعيط لـ ${contact}؟` : 'واخا، شكون بغيتي نعيط ليه؟';
    if (language === 'ar') return contact ? `حسناً، هل أؤكد الاتصال بـ ${contact}؟` : 'بمن ترغب أن أتصل؟';
    if (language === 'fr') return contact ? `Très bien, confirmez-vous l’appel vers ${contact} ?` : 'Qui souhaitez-vous appeler ?';
    return contact ? `Should I go ahead and open the dialer for ${contact}?` : 'Who would you like to call?';
  }

  if (call.name === 'prepare_message') {
    const channel = a.channel === 'sms' ? 'SMS' : 'WhatsApp';
    const recipient = String(a.recipient || '');
    if (language === 'darija') return `واخا، وجدت رسالة ${channel}${recipient ? ` لـ ${recipient}` : ''}. واش كتأكد بغيتي نحلها؟`;
    if (language === 'ar') return `حسناً، جهّزت رسالة ${channel}${recipient ? ` إلى ${recipient}` : ''}. هل تؤكد المتابعة؟`;
    if (language === 'fr') return `Message ${channel} prêt${recipient ? ` pour ${recipient}` : ''}. Confirmez-vous ?`;
    return `${channel} draft ready${recipient ? ` for ${recipient}` : ''}. Please confirm to proceed.`;
  }

  if (call.name === 'create_reminder') {
    const title = String(a.title || '');
    const datetime = String(a.datetime || '');
    if (language === 'darija') return `واخا، غادي نوجد ليك التذكير: ${title}${datetime ? ` (${datetime})` : ''}.`;
    if (language === 'ar') return `حاضر، تم تجهيز التذكير: ${title}${datetime ? ` (${datetime})` : ''}.`;
    if (language === 'fr') return `Rappel préparé : ${title}${datetime ? ` (${datetime})` : ''}.`;
    return `Reminder set: ${title}${datetime ? ` (${datetime})` : ''}.`;
  }

  if (call.name === 'set_alarm') {
    const time = String(a.time || '');
    if (language === 'darija') return `واخا، غادي نضبط المنبّه مع ${time}.`;
    if (language === 'ar') return `حاضر، سأضبط المنبه على ${time}.`;
    if (language === 'fr') return `Alarme préparée pour ${time}.`;
    return `Alarm prepared for ${time}.`;
  }

  if (call.name === 'create_note') {
    const title = String(a.title || '');
    if (language === 'darija') return `حاضر، غادي نسجل الملاحظة: ${title}.`;
    if (language === 'ar') return `حاضر، سأحفظ الملاحظة: ${title}.`;
    if (language === 'fr') return `Note enregistrée : ${title}.`;
    return `Note saved: ${title}.`;
  }

  if (call.name === 'save_memory') {
    const key = String(a.key || '');
    if (language === 'darija') return `واش كتوافق نحفظ "${key}" فالذاكرة ديالك؟`;
    if (language === 'ar') return `هل توافق على حفظ "${key}" في ذاكرتك؟`;
    if (language === 'fr') return `Souhaitez-vous enregistrer « ${key} » dans votre mémoire ?`;
    return `Approve saving "${key}" to your personal memory?`;
  }

  if (language === 'darija') return 'حاضر، وجدت الطلب ديالك.';
  if (language === 'ar') return 'حاضر، تم تجهيز طلبك.';
  if (language === 'fr') return 'Demande prête.';
  return 'Request prepared.';
}

function extractSearchSources(steps: unknown[] | undefined): Array<{ url: string; title?: string }> {
  const seen = new Set<string>();
  const sources: Array<{ url: string; title?: string }> = [];
  for (const step of steps ?? []) {
    if (!step || typeof step !== 'object') continue;
    const s = step as { type?: string; content?: Array<{ type?: string; annotations?: Array<{ type?: string; url?: string; title?: string }> }> };
    if (s.type !== 'model_output' || !Array.isArray(s.content)) continue;
    for (const block of s.content) {
      if (block.type !== 'text' || !Array.isArray(block.annotations)) continue;
      for (const ann of block.annotations) {
        if (ann.type === 'url_citation' && typeof ann.url === 'string' && !seen.has(ann.url)) {
          try {
            const parsed = new URL(ann.url);
            if (parsed.protocol === 'https:' || parsed.protocol === 'http:') {
              seen.add(ann.url);
              sources.push({ url: ann.url, title: typeof ann.title === 'string' ? ann.title : parsed.hostname });
            }
          } catch {
            // Skip malformed URLs
          }
        }
      }
    }
  }
  return sources;
}

function classifyError(error: unknown): { status: number; code: string; message: string } {
  const raw = error instanceof Error ? error.message : String(error);
  const statusMatch = (error as { status?: number })?.status;
  if (raw.includes('API_KEY_INVALID') || (statusMatch === 400 && raw.toLowerCase().includes('api key'))) {
    return { status: 400, code: 'API_KEY_INVALID', message: 'Gemini API key is invalid. Please check Settings > Secrets.' };
  }
  if (raw.includes('PERMISSION_DENIED') || statusMatch === 403) {
    return { status: 403, code: 'PERMISSION_DENIED', message: 'Gemini API permission denied. Please verify your API key in Settings > Secrets.' };
  }
  if (raw.includes('RESOURCE_EXHAUSTED') || statusMatch === 429) {
    return { status: 429, code: 'RESOURCE_EXHAUSTED', message: 'Gemini API quota reached. Please try again shortly or check your billing quota.' };
  }
  if (raw.includes('NOT_FOUND') || statusMatch === 404) {
    return { status: 404, code: 'NOT_FOUND', message: 'Requested Gemini model endpoint was not found.' };
  }
  return { status: 500, code: 'AI_ERROR', message: raw || 'Unexpected assistant error.' };
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '10mb' }));

  app.use((_req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('Referrer-Policy', 'strict-origin-when-cross-origin');
    next();
  });

  app.get('/api/health', (_req: Request, res: Response) => {
    res.json({
      status: 'ok',
      service: 'VORTEX',
      aiConfigured: isGeminiConfigured(),
      timestamp: Date.now(),
    });
  });

  app.post('/api/assistant/chat', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured on the server. Add GEMINI_API_KEY in Settings > Secrets.',
      });
      return;
    }

    try {
      const body = req.body ?? {};
      const messages = Array.isArray(body.messages) ? body.messages : [];
      if (messages.length === 0) {
        res.status(400).json({ code: 'INVALID_INPUT', message: 'Messages array is required.' });
        return;
      }

      const language = ALLOWED_LANGS.has(body.language) ? String(body.language) : 'darija';
      const reasoningDepth = ALLOWED_DEPTHS.has(body.reasoningDepth)
        ? (body.reasoningDepth as 'minimal' | 'low' | 'medium' | 'high')
        : 'minimal';
      const useGoogleSearch = Boolean(body.useGoogleSearch);
      const isNativeAndroid = Boolean(body.isNativeAndroid);
      const userName = typeof body.userName === 'string' ? body.userName.slice(0, 60) : '';
      const deviceState = body.deviceState && typeof body.deviceState === 'object' ? (body.deviceState as Record<string, unknown>) : undefined;

      const memories = Array.isArray(body.memories)
        ? body.memories
            .filter(
              (m: unknown): m is { category: string; key: string; value: string; enabled?: boolean } =>
                Boolean(m) &&
                typeof m === 'object' &&
                typeof (m as { key?: unknown }).key === 'string' &&
                typeof (m as { value?: unknown }).value === 'string'
            )
            .filter((m: { enabled?: boolean }) => m.enabled !== false)
            .slice(0, 20)
            .map((m: { category?: string; key: string; value: string }) => ({
              category: typeof m.category === 'string' ? m.category.slice(0, 24) : 'preference',
              key: m.key.slice(0, 80),
              value: m.value.slice(0, 240),
            }))
        : [];

      const contextLimit = Math.max(2, Math.min(20, Number(body.contextWindowSize) || 10));
      const trimmed = messages.slice(-contextLimit);

      const inputSteps = trimmed
        .filter(
          (m: unknown): m is { role: string; text: string } =>
            Boolean(m) &&
            typeof m === 'object' &&
            typeof (m as { text?: unknown }).text === 'string' &&
            (m as { text: string }).text.trim().length > 0
        )
        .map((m: { role: string; text: string }) => ({
          type: (m.role === 'assistant' ? 'model_output' : 'user_input') as 'model_output' | 'user_input',
          content: [{ type: 'text' as const, text: m.text.slice(0, 4000) }],
        }));

      if (inputSteps.length === 0) {
        res.status(400).json({ code: 'INVALID_INPUT', message: 'At least one non-empty message is required.' });
        return;
      }

      const systemInstruction = buildVortexSystemInstruction({
        language,
        userName,
        memories,
        deviceState,
        isNativeAndroid,
      });

      const tools = useGoogleSearch ? [{ type: 'google_search' as const }, ...VORTEX_TOOLS] : [...VORTEX_TOOLS];

      const interaction1 = await ai.interactions.create({
        model: 'gemini-helium',
        input: inputSteps,
        system_instruction: systemInstruction,
        tools,
        generation_config: {
          thinking_level: reasoningDepth,
        },
        store: false,
      });

      const steps = Array.isArray(interaction1.steps) ? interaction1.steps : [];
      const rawCalls = steps.filter(
        (step): step is { type: 'function_call'; id: string; name: string; arguments: Record<string, unknown> } =>
          Boolean(step) && typeof step === 'object' && (step as { type?: string }).type === 'function_call'
      );

      const toolCalls = rawCalls.map((call) => ({
        id: call.id || `call_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
        name: call.name,
        args: call.arguments && typeof call.arguments === 'object' ? call.arguments : {},
        requiresConfirmation: SENSITIVE_TOOLS.has(call.name),
      }));

      let reply = (interaction1.output_text ?? '').trim();
      let allSteps = steps;

      // Turn 2 stateless continuation for immediate read-only device info calls when the model didn't include spoken text
      const readOnlyCalls = toolCalls.filter(
        (tc) => tc.name === 'get_battery_status' || tc.name === 'get_device_info'
      );
      if (!reply && readOnlyCalls.length > 0 && readOnlyCalls.length === toolCalls.length && deviceState) {
        const resultSteps = readOnlyCalls.map((tc) => ({
          type: 'function_result' as const,
          call_id: tc.id,
          name: tc.name,
          result: JSON.stringify(
            tc.name === 'get_battery_status'
              ? {
                  batteryLevel: deviceState.batteryLevel ?? null,
                  batteryCharging: deviceState.batteryCharging ?? null,
                }
              : deviceState
          ),
        }));

        try {
          const interaction2 = await ai.interactions.create({
            model: 'gemini-helium',
            input: [...inputSteps, ...steps, ...resultSteps],
            system_instruction: systemInstruction,
            tools,
            generation_config: {
              thinking_level: 'minimal',
            },
            store: false,
          });
          reply = (interaction2.output_text ?? '').trim();
          if (Array.isArray(interaction2.steps)) {
            allSteps = [...steps, ...interaction2.steps];
          }
        } catch {
          // Gracefully format reply from real deviceState below
        }
      }

      if (!reply && toolCalls.length > 0) {
        reply = formatLocalizedToolReply(language, toolCalls[0], deviceState);
      }

      const sources = extractSearchSources(allSteps);

      res.json({
        reply,
        toolCalls,
        sources,
        language,
        interactionId: interaction1.id ?? null,
      });
    } catch (error) {
      const info = classifyError(error);
      res.status(info.status).json({ code: info.code, message: info.message });
    }
  });

  app.post('/api/assistant/tts', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured.',
      });
      return;
    }

    try {
      const text = typeof req.body?.text === 'string' ? req.body.text.trim().slice(0, 1200) : '';
      if (!text) {
        res.status(400).json({ code: 'INVALID_INPUT', message: 'Text is required for TTS.' });
        return;
      }

      const language = ALLOWED_LANGS.has(req.body?.language) ? String(req.body.language) : 'darija';
      const voice = ALLOWED_VOICES.has(req.body?.voice) ? String(req.body.voice) : 'Charon';

      const stylePrompt =
        language === 'darija'
          ? 'Calm, confident, natural Moroccan personal assistant voice, crisp articulation'
          : language === 'ar'
          ? 'Calm, confident, articulate Arabic personal assistant voice'
          : language === 'fr'
          ? 'Calm, confident, modern French personal assistant voice'
          : 'Calm, confident, futuristic personal assistant voice';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.8-flash-lite-tts',
        input: [
          {
            type: 'text',
            text,
            annotations: [
              {
                type: 'speech_metadata',
                style: stylePrompt,
              },
            ],
          },
        ],
        response_format: { type: 'audio' },
        generation_config: {
          speech_config: [
            {
              language: VOICE_LANG_MAP[language] || 'ar-MA',
              voice,
            },
          ],
        },
        store: false,
      });

      const audio = interaction.output_audio;
      if (!audio?.data) {
        res.status(502).json({ code: 'TTS_EMPTY', message: 'No audio returned by TTS model.' });
        return;
      }

      res.json({
        audioBase64: audio.data,
        mimeType: audio.mime_type || 'audio/wav',
      });
    } catch (error) {
      const info = classifyError(error);
      res.status(info.status).json({ code: info.code, message: info.message });
    }
  });

  app.post('/api/assistant/transcribe', async (req: Request, res: Response) => {
    if (!isGeminiConfigured()) {
      res.status(503).json({
        code: 'API_KEY_MISSING',
        message: 'Gemini API key is not configured.',
      });
      return;
    }

    try {
      const audioBase64 = typeof req.body?.audioBase64 === 'string' ? req.body.audioBase64.trim() : '';
      const mimeType = typeof req.body?.mimeType === 'string' ? req.body.mimeType.trim() : 'audio/webm';
      const language = ALLOWED_LANGS.has(req.body?.language) ? String(req.body.language) : 'darija';

      if (!audioBase64) {
        res.status(400).json({ code: 'INVALID_INPUT', message: 'Audio data is required.' });
        return;
      }

      const allowedMimes = new Set(['audio/webm', 'audio/mp4', 'audio/wav', 'audio/mpeg', 'audio/mp3', 'audio/ogg']);
      const safeMime = allowedMimes.has(mimeType.split(';')[0]) ? mimeType.split(';')[0] : 'audio/webm';

      const hint =
        language === 'darija'
          ? 'Transcribe accurately. The speaker may speak Moroccan Darija (الدارجة المغربية), Arabic, French, or English. Output only the spoken transcript.'
          : 'Transcribe this audio accurately. Output only the spoken transcript.';

      const interaction = await audioAi.interactions.create({
        model: 'gemini-3.5-transcribe',
        input: [
          {
            type: 'audio',
            data: audioBase64,
            mime_type: safeMime,
          },
          {
            type: 'text',
            text: hint,
          },
        ],
        store: false,
      });

      res.json({
        transcript: (interaction.output_text ?? '').trim(),
      });
    } catch (error) {
      const info = classifyError(error);
      res.status(info.status).json({ code: info.code, message: info.message });
    }
  });

  const isProd = process.env.NODE_ENV === 'production';
  const distPath = path.resolve(process.cwd(), 'dist');

  if (!isProd) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else if (fs.existsSync(distPath)) {
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`VORTEX server running on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start VORTEX server:', err);
  process.exit(1);
});
