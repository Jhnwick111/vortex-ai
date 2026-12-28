import React, { useState } from 'react';
import { RefreshCw, Shield } from 'lucide-react';
import { I18N } from '../lib/i18n';
import type { PermissionState, VortexLanguage, VortexPermissions } from '../types/vortex';

interface PermissionsScreenProps {
  language: VortexLanguage;
  permissions: VortexPermissions;
  isNativeAndroid: boolean;
  onRefresh: () => void;
}

const STATE_LABEL: Record<PermissionState, { label: string; color: string }> = {
  granted: { label: 'Granted', color: 'text-emerald-700 dark:text-emerald-400' },
  denied: { label: 'Denied', color: 'text-red-700 dark:text-red-400' },
  prompt: { label: 'Not requested', color: 'text-amber-700 dark:text-amber-400' },
  unavailable: { label: 'Unavailable', color: 'text-[#5C5548] dark:text-[#9E9686]' },
  native_only: { label: 'Android APK only', color: 'text-[#5C5548] dark:text-[#9E9686]' },
};

export const PermissionsScreen: React.FC<PermissionsScreenProps> = ({
  language,
  permissions,
  isNativeAndroid,
  onRefresh,
}) => {
  const t = I18N[language];
  const [feedback, setFeedback] = useState<string | null>(null);

  const requestMic = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach((tr) => tr.stop());
      setFeedback('Microphone permission granted.');
    } catch {
      setFeedback('Microphone permission was denied or unavailable.');
    }
    onRefresh();
  };

  const requestNotifications = async () => {
    if (typeof Notification === 'undefined') {
      setFeedback('Notifications API is unavailable in this browser.');
      return;
    }
    const res = await Notification.requestPermission();
    setFeedback(`Notifications permission: ${res}.`);
    onRefresh();
  };

  const requestLocation = () => {
    if (!navigator.geolocation) {
      setFeedback('Geolocation is unavailable.');
      return;
    }
    navigator.geolocation.getCurrentPosition(
      () => {
        setFeedback('Location permission granted.');
        onRefresh();
      },
      () => {
        setFeedback('Location permission denied or unavailable.');
        onRefresh();
      }
    );
  };

  const requestNative = (name: string) => {
    if (isNativeAndroid && window.VortexAndroid) {
      window.VortexAndroid.requestPermission(name);
      setFeedback(`Opened Android prompt/settings for ${name}.`);
    } else {
      setFeedback(`${name} is an Android native permission managed inside the installed VORTEX APK.`);
    }
  };

  const rows: Array<{
    key: keyof VortexPermissions;
    title: string;
    desc: string;
    action?: () => void;
  }> = [
    {
      key: 'microphone',
      title: 'Microphone',
      desc: 'Required for push-to-talk and voice conversations.',
      action: requestMic,
    },
    {
      key: 'notifications',
      title: 'Notifications',
      desc: 'Display reminders and foreground service indicator.',
      action: requestNotifications,
    },
    {
      key: 'geolocation',
      title: 'Location',
      desc: 'Optional for local weather or nearby place queries.',
      action: requestLocation,
    },
    {
      key: 'batteryApi',
      title: 'Battery Readout',
      desc: 'Reads real battery percentage and charging status.',
    },
    {
      key: 'androidForegroundVoice',
      title: 'Android Foreground Voice Service',
      desc: 'Supports user-controlled "Hey VORTEX" listening with a persistent notification.',
      action: () => requestNative('FOREGROUND_SERVICE_MICROPHONE'),
    },
    {
      key: 'androidNotificationListener',
      title: 'Android Notification Listener',
      desc: 'Allows VORTEX to read authorized notifications on request.',
      action: () => requestNative('NOTIFICATION_LISTENER'),
    },
    {
      key: 'androidAccessibility',
      title: 'Android Accessibility Service',
      desc: 'Opt-in navigation helpers (back, home, notification shade).',
      action: () => requestNative('ACCESSIBILITY_SERVICE'),
    },
    {
      key: 'androidPhoneCall',
      title: 'Android Phone Dialer',
      desc: 'Used after explicit confirmation to initiate phone calls.',
      action: () => requestNative('CALL_PHONE'),
    },
    {
      key: 'androidSms',
      title: 'Android SMS Intent',
      desc: 'Prepares SMS drafts with user confirmation before sending.',
      action: () => requestNative('SEND_SMS'),
    },
  ];

  return (
    <div className="space-y-6 animate-vortex-fade-up">
      <div className="flex items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <Shield className="w-6 h-6 text-[#D4AF37]" />
          <div>
            <h1 className="font-display text-2xl font-bold">{t.nav.permissions}</h1>
            <p className="text-xs text-[#5C5548] dark:text-[#9E9686]">
              {isNativeAndroid ? t.status.nativeMode : t.status.browserMode}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          className="min-h-[40px] px-4 rounded-xl border border-[#D4AF37]/25 text-xs font-medium inline-flex items-center gap-1.5 cursor-pointer"
        >
          <RefreshCw className="w-3.5 h-3.5" />
          <span>Refresh</span>
        </button>
      </div>

      {feedback && (
        <div className="p-3.5 rounded-xl bg-[#F2EEE5] dark:bg-[#0F1219] border border-[#D4AF37]/25 text-xs">
          {feedback}
        </div>
      )}

      <div className="divide-y divide-[#D4AF37]/15">
        {rows.map((row) => {
          const st = STATE_LABEL[permissions[row.key]];
          return (
            <div key={row.key} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div>
                <div className="text-sm font-semibold">
                  {row.title}{' '}
                  <span className={`text-xs font-medium ms-2 ${st.color}`}>· {st.label}</span>
                </div>
                <p className="text-xs text-[#5C5548] dark:text-[#9E9686] mt-0.5">{row.desc}</p>
              </div>
              {row.action && (
                <button
                  type="button"
                  onClick={row.action}
                  className="min-h-[40px] px-4 rounded-xl border border-[#D4AF37]/30 hover:border-[#D4AF37] text-xs font-medium shrink-0 cursor-pointer"
                >
                  {t.actions.request}
                </button>
              )}
            </div>
          );
        })}
      </div>
    </div>
  );
};
