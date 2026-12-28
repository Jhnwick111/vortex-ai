import type { TtsVoiceName, VortexLanguage } from '../types/vortex';
import { getBcp47Lang } from './i18n';
import { isNativeAndroid } from './deviceBridge';

let activeAudioEl: HTMLAudioElement | null = null;
let activeAudioUrl: string | null = null;
let activeTtsAbort: AbortController | null = null;

export function stopAllSpeech(): void {
  if (activeTtsAbort) {
    try {
      activeTtsAbort.abort();
    } catch {
      // Ignore
    }
    activeTtsAbort = null;
  }
  if (activeAudioEl) {
    try {
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {
      // Ignore
    }
    activeAudioEl = null;
  }
  if (activeAudioUrl) {
    URL.revokeObjectURL(activeAudioUrl);
    activeAudioUrl = null;
  }
  if (isNativeAndroid() && window.VortexAndroid) {
    try {
      window.VortexAndroid.stopSpeaking();
    } catch {
      // Ignore
    }
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {
      // Ignore
    }
  }
}

export function speakWithBrowserFallback(
  text: string,
  language: VortexLanguage,
  speed: number,
  onStart?: () => void,
  onEnd?: () => void
): boolean {
  if (isNativeAndroid() && window.VortexAndroid) {
    try {
      onStart?.();
      window.VortexAndroid.speak(text, getBcp47Lang(language), speed);
      const estMs = Math.max(1500, Math.min(12000, (text.length * 65) / Math.max(0.5, speed)));
      window.setTimeout(() => onEnd?.(), estMs);
      return true;
    } catch {
      onEnd?.();
      return false;
    }
  }

  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    onEnd?.();
    return false;
  }

  try {
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    const bcp47 = getBcp47Lang(language);
    utterance.lang = bcp47;
    utterance.rate = Math.max(0.6, Math.min(1.5, speed));

    const voices = window.speechSynthesis.getVoices();
    const exactMatch = voices.find((v) => v.lang.toLowerCase() === bcp47.toLowerCase());
    const prefixMatch = voices.find((v) => v.lang.toLowerCase().startsWith(bcp47.split('-')[0]));
    if (exactMatch || prefixMatch) {
      utterance.voice = exactMatch || prefixMatch || null;
    }

    utterance.onstart = () => onStart?.();
    utterance.onend = () => onEnd?.();
    utterance.onerror = () => onEnd?.();
    window.speechSynthesis.speak(utterance);
    return true;
  } catch {
    onEnd?.();
    return false;
  }
}

export async function speakVortexText(params: {
  text: string;
  language: VortexLanguage;
  engine: 'gemini' | 'native';
  voice: TtsVoiceName;
  speed: number;
  onStart?: () => void;
  onEnd?: () => void;
}): Promise<void> {
  const { text, language, engine, voice, speed, onStart, onEnd } = params;
  const trimmed = text.trim();
  if (!trimmed) {
    onEnd?.();
    return;
  }

  stopAllSpeech();

  if (engine === 'native' || !navigator.onLine) {
    speakWithBrowserFallback(trimmed, language, speed, onStart, onEnd);
    return;
  }

  const controller = new AbortController();
  activeTtsAbort = controller;

  try {
    const res = await fetch('/api/assistant/tts', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text: trimmed, language, voice, speed }),
      signal: controller.signal,
    });

    if (controller.signal.aborted) {
      onEnd?.();
      return;
    }

    if (!res.ok) {
      speakWithBrowserFallback(trimmed, language, speed, onStart, onEnd);
      return;
    }

    const data = (await res.json()) as { audioBase64?: string; mimeType?: string };
    if (controller.signal.aborted || !data.audioBase64) {
      if (!controller.signal.aborted) {
        speakWithBrowserFallback(trimmed, language, speed, onStart, onEnd);
      } else {
        onEnd?.();
      }
      return;
    }

    const binary = atob(data.audioBase64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: data.mimeType || 'audio/wav' });
    const url = URL.createObjectURL(blob);
    activeAudioUrl = url;

    const audio = new Audio(url);
    audio.playbackRate = Math.max(0.7, Math.min(1.4, speed));
    activeAudioEl = audio;

    audio.onplay = () => onStart?.();
    audio.onended = () => {
      stopAllSpeech();
      onEnd?.();
    };
    audio.onerror = () => {
      stopAllSpeech();
      speakWithBrowserFallback(trimmed, language, speed, onStart, onEnd);
    };

    await audio.play();
  } catch (err) {
    if (err instanceof DOMException && err.name === 'AbortError') {
      onEnd?.();
      return;
    }
    speakWithBrowserFallback(trimmed, language, speed, onStart, onEnd);
  } finally {
    if (activeTtsAbort === controller) {
      activeTtsAbort = null;
    }
  }
}

export async function transcribeRecordedAudio(
  blob: Blob,
  language: VortexLanguage
): Promise<{ transcript: string; error?: string }> {
  try {
    const buffer = await blob.arrayBuffer();
    const bytes = new Uint8Array(buffer);
    let binary = '';
    for (let i = 0; i < bytes.byteLength; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    const audioBase64 = btoa(binary);
    const res = await fetch('/api/assistant/transcribe', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        audioBase64,
        mimeType: blob.type || 'audio/webm',
        language,
      }),
    });
    const data = (await res.json()) as { transcript?: string; message?: string };
    if (!res.ok) {
      return { transcript: '', error: data.message || `Transcription failed (${res.status}).` };
    }
    return { transcript: (data.transcript || '').trim() };
  } catch (err) {
    return {
      transcript: '',
      error: err instanceof Error ? err.message : 'Transcription network error.',
    };
  }
}

export interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onresult: ((event: { results: ArrayLike<{ isFinal: boolean; 0: { transcript: string } }> }) => void) | null;
  onerror: ((event: { error: string }) => void) | null;
  onend: (() => void) | null;
}

export function getSpeechRecognitionCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as {
    SpeechRecognition?: new () => SpeechRecognitionLike;
    webkitSpeechRecognition?: new () => SpeechRecognitionLike;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

const WAKE_REGEX =
  /\b(hey|hi|ok|okay)\s+vortex\b[.,!?،\s]*|(يا|آ|أ|هاي)\s*(فورتكس|vortex)[.,!?،\s]*/gi;

export function containsWakePhrase(transcript: string): boolean {
  WAKE_REGEX.lastIndex = 0;
  return WAKE_REGEX.test(transcript);
}

export function stripWakePhrase(transcript: string): string {
  WAKE_REGEX.lastIndex = 0;
  return transcript.replace(WAKE_REGEX, '').trim();
}
