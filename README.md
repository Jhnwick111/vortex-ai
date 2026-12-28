# VORTEX – Advanced Moroccan Personal AI Assistant

> **VORTEX – Intelligence Beyond Limits.**

VORTEX is a Moroccan personal AI assistant designed primarily for **Moroccan Darija (الدارجة المغربية)** with full support for **Arabic (العربية)**, **French (Français)**, and **English**.

It combines a futuristic **Obsidian Black & Metallic Gold** (plus **Ivory & Gold** light theme) React 19 interface, a secure **Express + Google Gemini** backend with structured tool calling, and a ready-to-compile **native Android Kotlin bridge** under `/android`.

---

## Architecture Overview

- **Frontend (`src/`)**: React 19, TypeScript, Tailwind CSS v4 (`@custom-variant dark`), RTL/LTR automatic direction switching, HTML5 Canvas real-time FFT audio waveform, amplitude-reactive VORTEX orb, and 14 complete screens.
- **Secure Backend (`server.ts`, `server/gemini.ts`)**: Express server keeping `GEMINI_API_KEY` strictly on the server:
  - `GET /api/health` — Online status & AI readiness check (never exposes keys).
  - `POST /api/assistant/chat` — Multi-turn Gemini (`gemini-helium`) Interactions API with Moroccan Darija system prompt, optional Google Search grounding, and structured tool calling.
  - `POST /api/assistant/tts` — Gemini neural speech synthesis (`gemini-3.8-flash-lite-tts` on `v1beta`) returning WAV audio.
  - `POST /api/assistant/transcribe` — Audio transcription (`gemini-3.5-transcribe` on `v1beta`).
- **Native Android Layer (`android/`)**: Kotlin WebView host exposing `window.VortexAndroid` (`@JavascriptInterface`) for:
  - Launching installed applications (`openApp`)
  - Opening system settings (`wifi`, `bluetooth`, `location`, `sound`, `brightness`, `battery`, `apps`, `notifications`)
  - Real battery, network, and device metadata
  - Preparing WhatsApp messages, SMS drafts, dialer intents, alarms, calendar events, and share sheets
  - Native `SpeechRecognizer` and `TextToSpeech`
  - Opt-in `VortexNotificationListener` and `VortexAccessibilityService`
  - Accessibility-based navigation (`Back`, `Home`, `Recents`, notifications, quick settings), scrolling, exact visible-label taps, and text entry into the focused field
  - User-controlled foreground `VortexVoiceService` with persistent notification and Stop action

---

## Screens Included

1. VORTEX Splash Screen
2. Onboarding (Language, Theme, Privacy Consent)
3. Main Dashboard (Reactive Orb, Waveform, Telemetry, Quick Actions)
4. Voice Assistant (Immersive Push-to-Talk & Wake-Phrase Controls)
5. Chat Interface (RTL/LTR, Tool Confirmation Cards, Grounded Citations)
6. Device Control Center (Telemetry, Settings Shortcuts, Reminders/Alarms/Notes/Tasks/Events/Notifications)
7. Application Launcher
8. Conversation History (Search, Resume, Export, Delete)
9. Personal Memory (Consent Toggle, Manual Add, Enable/Disable, Delete)
10. Permissions Manager (Live Browser & Android Bridge Status)
11. AI Settings
12. Voice Settings
13. Privacy and Security
14. About VORTEX

---

## Honest Runtime Capabilities

### In Web Browser Preview
- **Real & Working**: Live Gemini Darija/AR/FR/EN chat, structured tool calling, Gemini Neural TTS & Web Speech fallback, Web Speech voice recognition, live AudioContext FFT orb/waveform, real Battery Status API (where supported by browser), Network Information API, Storage Estimate API, local Reminders/Alarms/Notes/Tasks/Events/Memories, Web Share API, and safe `wa.me` / `sms:` / `tel:` handoff links.
- **Requires Installed Android APK**: Direct Android system setting intents, launching arbitrary installed apps, reading active notifications (`NotificationListenerService`), `AccessibilityService`, and background foreground-service wake-word listening.

### Wake Phrase ("Hey VORTEX") Limitations
Continuous low-power background hotword detection is restricted by Android battery optimization and privacy policies. `VortexVoiceService` implements a transparent, user-controlled foreground service with a persistent notification and immediate Stop action. For production-grade low-power offline wake-word detection, integrate a dedicated on-device KWS library (such as Porcupine or openWakeWord). Push-to-talk is always available as a reliable primary option.

---

## Environment Setup & Web Development

1. Copy `.env.example` to `.env` and set `GEMINI_API_KEY` (never commit `.env` or embed keys in frontend or APK code).
2. Install dependencies:
   ```bash
   npm install
   ```
3. Run the full-stack dev server on port 3000:
   ```bash
   npm run dev
   ```
4. Build for production:
   ```bash
   npm run build
   ```

---

## Android APK Build Instructions

1. Deploy your VORTEX Express backend over HTTPS (with `GEMINI_API_KEY` configured strictly on the server).
2. Open `/android` in **Android Studio (Ladybug or newer)** with JDK 17.
3. Build with your deployed HTTPS frontend/backend origin (never put `GEMINI_API_KEY` in the APK):
   ```bash
   cd android
   gradle wrapper --gradle-version 8.9
   ./gradlew assembleDebug -PVORTEX_WEB_URL=https://your-deployed-vortex-domain
   ```
   On Windows use `gradlew.bat` instead of `./gradlew`. This source archive does not include the Gradle Wrapper scripts/JAR; generate them once with Gradle 8.9 as shown above. Android Gradle Plugin 8.7.2 requires a compatible Gradle 8.9+ installation.
4. Open VORTEX on the phone, then enable **VORTEX Accessibility** in Android Settings → Accessibility. This opt-in is required for navigation, tapping visible labels, scrolling, and typing into the currently focused field. Grant only the permissions you want to use. The app does not record screen contents; text-label matching is performed transiently to carry out the requested action.
   Output APK: `android/app/build/outputs/apk/debug/app-debug.apk`.
5. Install on an Android 8.0+ (API 26+) device:
   ```bash
   adb install -r app/build/outputs/apk/debug/app-debug.apk
   ```

---

## Testing Checklist

- **Darija Conversation**: Say or type `"السلام"` / `"شحال عندي فالبطارية؟"` / `"حل ليا واتساب"`.
- **Confirmation Safety**: Ask `"بغيت نعيط لمحمد"` or `"وجد رسالة واتساب"` and verify VORTEX requires explicit confirmation before opening any dialer or message draft.
- **Offline Fallback**: Disconnect network and test `"شحال عندي فالبطارية؟"` or `"حل واتساب"`.
- **RTL/LTR & Theme**: Switch between Moroccan Darija (RTL) / Arabic (RTL) / French (LTR) / English (LTR) and Obsidian Gold / Ivory Gold themes.
- **Privacy Controls**: Export all data as JSON, delete individual memories/conversations, and verify API keys never appear in client bundles.
- **Android Accessibility**: Enable the service manually and test Back/Home/Recents/notifications/quick settings, scrolling, exact-label taps, and focused-field text entry. VORTEX asks for confirmation for text entry and visible-label taps. Do not authorize actions that send, purchase, delete, or approve sensitive items without reviewing the exact target and content.
