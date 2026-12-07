import { useRef, useState } from 'react';
import {
  Check,
  Music,
  Play,
  ShieldCheck,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import { BUILTIN_RINGTONES } from '../data/defaultContacts';
import { AnnouncerSettings, BuiltinRingtoneId } from '../types/announcer';
import { progressToSpeechRate } from '../utils/announcerEngine';

interface SettingsPanelProps {
  settings: AnnouncerSettings;
  onUpdateSettings: (patch: Partial<AnnouncerSettings>) => void;
  onSelectAudioFile: (file: File) => void;
  onSelectBuiltinRingtone: (id: BuiltinRingtoneId, label: string) => void;
  onClearRingtone: () => void;
  onPreviewRingtone: () => void;
  onStopRingtonePreview: () => void;
  isPreviewingRingtone: boolean;
  onTestVoice: () => void;
  isTestingVoice: boolean;
  onRequestBrowserNotification: () => Promise<void>;
  toastMessage: string | null;
}

export function SettingsPanel({
  settings,
  onUpdateSettings,
  onSelectAudioFile,
  onSelectBuiltinRingtone,
  onClearRingtone,
  onPreviewRingtone,
  onStopRingtonePreview,
  isPreviewingRingtone,
  onTestVoice,
  isTestingVoice,
  onRequestBrowserNotification,
}: SettingsPanelProps) {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [notifFeedback, setNotifFeedback] = useState<string | null>(null);

  const speechRate = progressToSpeechRate(settings.speechRateProgress);

  const handleToggleBasicPerm = async () => {
    const next = !settings.permissionsGranted.phoneContactsMedia;
    onUpdateSettings({
      permissionsGranted: {
        ...settings.permissionsGranted,
        phoneContactsMedia: next,
      },
    });
    if (next) {
      await onRequestBrowserNotification();
      setNotifFeedback('Phone, contacts, and audio output ready.');
      window.setTimeout(() => setNotifFeedback(null), 3000);
    }
  };

  const handleToggleOverlayPerm = () => {
    const next = !settings.permissionsGranted.overlayDisplay;
    onUpdateSettings({
      permissionsGranted: {
        ...settings.permissionsGranted,
        overlayDisplay: next,
      },
    });
  };

  return (
    <div className="space-y-6">
      {/* Master Announcer Service Toggle Card */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6">
        <div className="flex items-center justify-between gap-4">
          <div className="min-w-0">
            <h2 className="text-lg font-bold text-[#1A1C1E]">Announcer Service</h2>
            <p className="text-sm text-slate-600 mt-0.5">
              {settings.serviceEnabled
                ? 'Service is ON · Incoming calls will be announced'
                : 'Service is OFF · Enable to announce incoming calls'}
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={settings.serviceEnabled}
            aria-label="Toggle Announcer Service"
            onClick={() => onUpdateSettings({ serviceEnabled: !settings.serviceEnabled })}
            className={`relative inline-flex h-8 w-14 shrink-0 cursor-pointer items-center rounded-full transition-colors duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              settings.serviceEnabled ? 'bg-sky-600' : 'bg-slate-300'
            }`}
          >
            <span
              className={`inline-block h-6 w-6 transform rounded-full bg-white shadow-sm transition-transform duration-200 ${
                settings.serviceEnabled ? 'translate-x-7' : 'translate-x-1'
              }`}
            />
          </button>
        </div>
      </section>

      {/* Step 1: Required Permissions */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#1A1C1E]">
            01. Required Permissions
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Runtime permissions mirrored from AndroidManifest.xml
          </p>
        </div>

        <div className="space-y-2.5">
          <button
            type="button"
            onClick={handleToggleBasicPerm}
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              settings.permissionsGranted.phoneContactsMedia
                ? 'bg-slate-900 text-white hover:bg-slate-800'
                : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            <span className="truncate">Allow Phone, Contacts &amp; Media</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium shrink-0">
              {settings.permissionsGranted.phoneContactsMedia ? (
                <>
                  <Check className="w-4 h-4 text-emerald-400" aria-hidden="true" />
                  <span>Granted</span>
                </>
              ) : (
                <>
                  <ShieldCheck className="w-4 h-4" aria-hidden="true" />
                  <span>Grant</span>
                </>
              )}
            </span>
          </button>

          <button
            type="button"
            onClick={handleToggleOverlayPerm}
            className={`w-full min-h-[46px] px-4 py-2.5 rounded-xl text-sm font-semibold flex items-center justify-between gap-3 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
              settings.permissionsGranted.overlayDisplay
                ? 'bg-slate-100 text-slate-800 border border-slate-200 hover:bg-slate-200/70'
                : 'bg-sky-600 text-white hover:bg-sky-700'
            }`}
          >
            <span className="truncate">Allow Display Over Other Apps</span>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium shrink-0">
              {settings.permissionsGranted.overlayDisplay ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" aria-hidden="true" />
                  <span>Allowed</span>
                </>
              ) : (
                <span>Enable</span>
              )}
            </span>
          </button>

          {notifFeedback && (
            <p className="text-xs text-slate-600 pt-1">{notifFeedback}</p>
          )}
        </div>
      </section>

      {/* Step 2: Custom Ringtone */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <div>
          <h2 className="text-base font-bold text-[#1A1C1E]">
            02. Custom Ringtone (कस्टम रिंगटोन)
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Play an audio file from your device or use a built-in tone during incoming calls
          </p>
        </div>

        <label className="flex items-start gap-3 min-h-[44px] py-1 cursor-pointer select-none">
          <input
            type="checkbox"
            checked={settings.useCustomRingtone}
            onChange={(e) => onUpdateSettings({ useCustomRingtone: e.target.checked })}
            className="mt-0.5 h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer shrink-0"
          />
          <span className="text-sm text-slate-800 leading-snug">
            Play Custom Ringtone on Call{' '}
            <span className="text-slate-500">(कॉल पर कस्टम रिंगटोन बजाएं)</span>
          </span>
        </label>

        <div className="pt-2 border-t border-slate-100 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div className="min-w-0 flex items-center gap-2 text-xs text-slate-600">
              <Music className="w-4 h-4 text-slate-400 shrink-0" aria-hidden="true" />
              <span className="truncate">
                Selected:{' '}
                <strong className="font-semibold text-slate-900">
                  {settings.customRingtoneSource === 'none'
                    ? 'None (कोई रिंगटोन नहीं चुनी गई)'
                    : settings.customRingtoneName}
                </strong>
              </span>
            </div>

            {settings.customRingtoneSource !== 'none' && (
              <button
                type="button"
                onClick={isPreviewingRingtone ? onStopRingtonePreview : onPreviewRingtone}
                className="min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold text-sky-700 hover:bg-sky-50 inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
              >
                {isPreviewingRingtone ? (
                  <>
                    <Square className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Stop</span>
                  </>
                ) : (
                  <>
                    <Play className="w-3.5 h-3.5 fill-current" aria-hidden="true" />
                    <span>Preview</span>
                  </>
                )}
              </button>
            )}
          </div>

          {/* Built-in tone selector */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            {BUILTIN_RINGTONES.map((tone) => {
              const isSelected =
                settings.customRingtoneSource === 'builtin' &&
                settings.builtinRingtoneId === tone.id;
              return (
                <button
                  key={tone.id}
                  type="button"
                  onClick={() => onSelectBuiltinRingtone(tone.id, tone.label)}
                  className={`min-h-[44px] px-3 py-2 rounded-xl text-left transition-colors border cursor-pointer ${
                    isSelected
                      ? 'bg-sky-50 border-sky-600 text-sky-900'
                      : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                  }`}
                >
                  <div className="text-xs font-semibold truncate">{tone.label.replace(' (Built-in)', '')}</div>
                  <div className="text-[11px] text-slate-500 truncate">{tone.hindiLabel} · {tone.durationLabel}</div>
                </button>
              );
            })}
          </div>

          {/* Upload custom MP3/WAV/OGG file + Clear */}
          <div className="flex items-center gap-2.5">
            <input
              ref={fileInputRef}
              type="file"
              accept="audio/*"
              className="hidden"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  onSelectAudioFile(file);
                }
                e.target.value = '';
              }}
            />
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="flex-1 min-h-[44px] px-4 py-2.5 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Select Audio File</span>
            </button>
            <button
              type="button"
              onClick={onClearRingtone}
              className="min-h-[44px] px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-sm font-semibold inline-flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Trash2 className="w-4 h-4" aria-hidden="true" />
              <span>Clear</span>
            </button>
          </div>
        </div>
      </section>

      {/* Step 3: Announcement & Photo Settings */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5">
        <div>
          <h2 className="text-base font-bold text-[#1A1C1E]">
            03. Announcement &amp; Photo Settings
          </h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Configure spoken caller ID, overlay popup, language, and speech speed
          </p>
        </div>

        <div className="space-y-1.5">
          <label className="flex items-start gap-3 min-h-[44px] py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.announceName}
              onChange={(e) => onUpdateSettings({ announceName: e.target.checked })}
              className="mt-0.5 h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer shrink-0"
            />
            <span className="text-sm text-slate-800">
              Speak Caller Name <span className="text-slate-500">(कॉलर का नाम बोलें)</span>
            </span>
          </label>

          <label className="flex items-start gap-3 min-h-[44px] py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.announceNumber}
              onChange={(e) => onUpdateSettings({ announceNumber: e.target.checked })}
              className="mt-0.5 h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer shrink-0"
            />
            <span className="text-sm text-slate-800">
              Speak Phone Number <span className="text-slate-500">(फ़ोन नंबर भी बोलें)</span>
            </span>
          </label>

          <label className="flex items-start gap-3 min-h-[44px] py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.showOverlay}
              onChange={(e) => onUpdateSettings({ showOverlay: e.target.checked })}
              className="mt-0.5 h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer shrink-0"
            />
            <span className="text-sm text-slate-800">
              Show Caller Photo &amp; Popup{' '}
              <span className="text-slate-500">(फोटो और पॉपअप दिखाएं)</span>
            </span>
          </label>

          <label className="flex items-start gap-3 min-h-[44px] py-1.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={settings.repeatAnnouncement}
              onChange={(e) => onUpdateSettings({ repeatAnnouncement: e.target.checked })}
              className="mt-0.5 h-5 w-5 rounded border-slate-300 text-sky-600 focus:ring-sky-600 cursor-pointer shrink-0"
            />
            <span className="text-sm text-slate-800">
              Repeat while ringing <span className="text-slate-500">(घंटी बजने तक दोहराएं)</span>
            </span>
          </label>
        </div>

        {/* Language Selection */}
        <div className="pt-3 border-t border-slate-100">
          <div className="text-sm font-semibold text-slate-900 mb-2.5">
            Language (भाषा चुनें)
          </div>
          <div className="grid grid-cols-2 gap-2.5 p-1 bg-slate-100 rounded-xl">
            <button
              type="button"
              onClick={() => onUpdateSettings({ language: 'hi' })}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                settings.language === 'hi'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Hindi (हिंदी)
            </button>
            <button
              type="button"
              onClick={() => onUpdateSettings({ language: 'en' })}
              className={`min-h-[44px] px-3 py-2 rounded-lg text-sm font-semibold transition-all whitespace-nowrap cursor-pointer ${
                settings.language === 'en'
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              English
            </button>
          </div>
        </div>

        {/* Voice Speed Slider */}
        <div className="pt-2">
          <div className="flex items-center justify-between mb-2">
            <label htmlFor="voice-speed-slider" className="text-sm font-semibold text-slate-900">
              Voice Speed (बोलने की गति)
            </label>
            <span className="text-sm font-mono tabular-nums font-semibold text-sky-700">
              {speechRate.toFixed(1)}x
            </span>
          </div>
          <input
            id="voice-speed-slider"
            type="range"
            min={0}
            max={15}
            step={1}
            value={settings.speechRateProgress}
            onChange={(e) => onUpdateSettings({ speechRateProgress: Number(e.target.value) })}
            className="voice-slider w-full"
          />
          <div className="flex justify-between text-[11px] font-mono tabular-nums text-slate-500 mt-1.5">
            <span>0.5x Slow</span>
            <span>1.0x Normal</span>
            <span>2.0x Fast</span>
          </div>
        </div>

        {/* Test Voice Button */}
        <button
          type="button"
          onClick={onTestVoice}
          className="w-full min-h-[46px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white hover:bg-slate-50 text-slate-900 text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
        >
          <Volume2 className="w-4 h-4 text-sky-600" aria-hidden="true" />
          <span>
            {isTestingVoice
              ? 'Speaking sample...'
              : 'Test Voice (आवाज़ चेक करें)'}
          </span>
        </button>
      </section>
    </div>
  );
}
