import { useCallback, useEffect, useRef, useState } from 'react';
import { Code2, History, Sliders, Users } from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import { AndroidCodeExplorer } from './components/AndroidCodeExplorer';
import { CallerOverlayBanner } from './components/CallerOverlayBanner';
import { CallSimulatorPanel } from './components/CallSimulatorPanel';
import { ContactsAndLogsView } from './components/ContactsAndLogsView';
import { SettingsPanel } from './components/SettingsPanel';
import { DEFAULT_CONTACTS } from './data/defaultContacts';
import {
  ActiveIncomingCall,
  AnnouncerSettings,
  BuiltinRingtoneId,
  CallLogEntry,
  Contact,
  DEFAULT_SETTINGS,
} from './types/announcer';
import {
  buildAnnouncementText,
  progressToSpeechRate,
  ringtonePlayer,
  speakAnnouncement,
  stopSpeech,
} from './utils/announcerEngine';

type ActiveTab = 'studio' | 'contacts' | 'logs' | 'android';

const STORAGE_KEYS = {
  settings: 'call_announcer_settings_v1',
  contacts: 'call_announcer_contacts_v1',
  logs: 'call_announcer_logs_v1',
};

function loadFromStorage<T>(key: string, fallback: T): T {
  try {
    const raw = localStorage.getItem(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('studio');
  const [settings, setSettings] = useState<AnnouncerSettings>(() => ({
    ...DEFAULT_SETTINGS,
    ...loadFromStorage<Partial<AnnouncerSettings>>(STORAGE_KEYS.settings, {}),
  }));
  const [contacts, setContacts] = useState<Contact[]>(() =>
    loadFromStorage<Contact[]>(STORAGE_KEYS.contacts, DEFAULT_CONTACTS)
  );
  const [callLogs, setCallLogs] = useState<CallLogEntry[]>(() =>
    loadFromStorage<CallLogEntry[]>(STORAGE_KEYS.logs, [])
  );

  // Simulator caller state
  const [selectedContactId, setSelectedContactId] = useState<string | 'custom' | 'unknown'>(
    () => DEFAULT_CONTACTS[0].id
  );
  const [customName, setCustomName] = useState('Suresh Gupta');
  const [customNumber, setCustomNumber] = useState('+91 98112 34567');

  // Uploaded audio blob URL (in-memory for current session)
  const [uploadedAudioUrl, setUploadedAudioUrl] = useState<string | null>(null);
  const [isPreviewingRingtone, setIsPreviewingRingtone] = useState(false);
  const [isTestingVoice, setIsTestingVoice] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Live incoming call state
  const [activeCall, setActiveCall] = useState<ActiveIncomingCall | null>(null);
  const [elapsedSeconds, setElapsedSeconds] = useState(0);

  const repeatTimerRef = useRef<number | null>(null);
  const startDelayTimerRef = useRef<number | null>(null);
  const elapsedTimerRef = useRef<number | null>(null);
  const toastTimerRef = useRef<number | null>(null);
  const activeCallRef = useRef<ActiveIncomingCall | null>(null);
  const callSessionIdRef = useRef<number>(0);

  useEffect(() => {
    activeCallRef.current = activeCall;
  }, [activeCall]);

  // Persist settings, contacts, and logs
  useEffect(() => {
    try {
      const serializable: AnnouncerSettings =
        settings.customRingtoneSource === 'file'
          ? {
              ...settings,
              customRingtoneSource: 'builtin',
              customRingtoneName: 'Classic Chime (Built-in)',
            }
          : settings;
      localStorage.setItem(STORAGE_KEYS.settings, JSON.stringify(serializable));
    } catch {
      // Ignore quota errors
    }
  }, [settings]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.contacts, JSON.stringify(contacts));
    } catch {
      // Ignore quota errors
    }
  }, [contacts]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEYS.logs, JSON.stringify(callLogs));
    } catch {
      // Ignore quota errors
    }
  }, [callLogs]);

  // Preload browser speech voices
  useEffect(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.getVoices();
    }
  }, []);

  // Cleanup audio and timers on unmount
  useEffect(() => {
    return () => {
      callSessionIdRef.current += 1;
      if (startDelayTimerRef.current) window.clearTimeout(startDelayTimerRef.current);
      if (repeatTimerRef.current) window.clearTimeout(repeatTimerRef.current);
      if (elapsedTimerRef.current) window.clearInterval(elapsedTimerRef.current);
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      stopSpeech();
      ringtonePlayer.stop();
    };
  }, []);

  const showToast = useCallback((message: string) => {
    setToastMessage(message);
    if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
    toastTimerRef.current = window.setTimeout(() => setToastMessage(null), 3200);
  }, []);

  const stopCallAudioAndTimers = useCallback(() => {
    callSessionIdRef.current += 1;
    if (startDelayTimerRef.current !== null) {
      window.clearTimeout(startDelayTimerRef.current);
      startDelayTimerRef.current = null;
    }
    if (repeatTimerRef.current !== null) {
      window.clearTimeout(repeatTimerRef.current);
      repeatTimerRef.current = null;
    }
    if (elapsedTimerRef.current !== null) {
      window.clearInterval(elapsedTimerRef.current);
      elapsedTimerRef.current = null;
    }
    stopSpeech();
    ringtonePlayer.setDucked(false);
    ringtonePlayer.stop();
    setIsPreviewingRingtone(false);
  }, []);

  const updateSettings = useCallback((patch: Partial<AnnouncerSettings>) => {
    setSettings((prev) => ({ ...prev, ...patch }));
  }, []);

  const handleSelectAudioFile = useCallback(
    (file: File) => {
      if (uploadedAudioUrl) {
        URL.revokeObjectURL(uploadedAudioUrl);
      }
      const nextUrl = URL.createObjectURL(file);
      setUploadedAudioUrl(nextUrl);
      setSettings((prev) => ({
        ...prev,
        useCustomRingtone: true,
        customRingtoneSource: 'file',
        customRingtoneName: file.name,
      }));
      showToast('कस्टम रिंगटोन सेट हो गई! Custom ringtone selected.');
    },
    [uploadedAudioUrl, showToast]
  );

  const handleSelectBuiltinRingtone = useCallback(
    (id: BuiltinRingtoneId, label: string) => {
      setSettings((prev) => ({
        ...prev,
        useCustomRingtone: true,
        customRingtoneSource: 'builtin',
        builtinRingtoneId: id,
        customRingtoneName: label,
      }));
      showToast(`Ringtone set to ${label}`);
    },
    [showToast]
  );

  const handleClearRingtone = useCallback(() => {
    ringtonePlayer.stop();
    setIsPreviewingRingtone(false);
    if (uploadedAudioUrl) {
      URL.revokeObjectURL(uploadedAudioUrl);
      setUploadedAudioUrl(null);
    }
    setSettings((prev) => ({
      ...prev,
      useCustomRingtone: false,
      customRingtoneSource: 'none',
      customRingtoneName: '',
    }));
    showToast('Custom ringtone cleared.');
  }, [uploadedAudioUrl, showToast]);

  const handlePreviewRingtone = useCallback(() => {
    if (settings.customRingtoneSource === 'none') return;
    ringtonePlayer.setDucked(false);
    ringtonePlayer.start({
      source: settings.customRingtoneSource,
      builtinId: settings.builtinRingtoneId,
      fileUrl: uploadedAudioUrl,
      loop: true,
    });
    setIsPreviewingRingtone(true);
  }, [settings.customRingtoneSource, settings.builtinRingtoneId, uploadedAudioUrl]);

  const handleStopRingtonePreview = useCallback(() => {
    ringtonePlayer.stop();
    setIsPreviewingRingtone(false);
  }, []);

  const handleTestVoice = useCallback(() => {
    const rate = progressToSpeechRate(settings.speechRateProgress);
    const sampleName = settings.language === 'hi' ? 'राहुल वर्मा' : 'Rahul Verma';
    const sampleText = buildAnnouncementText(sampleName, '+91 98765 43210', settings);

    setIsTestingVoice(true);
    const ok = speakAnnouncement(sampleText, settings.language, rate, {
      onStart: () => setIsTestingVoice(true),
      onEnd: () => setIsTestingVoice(false),
      onError: () => setIsTestingVoice(false),
    });

    if (!ok) {
      setIsTestingVoice(false);
      showToast('Speech synthesis is unavailable in this browser.');
    }
  }, [settings, showToast]);

  const handleRequestBrowserNotification = useCallback(async () => {
    if (typeof window !== 'undefined' && 'Notification' in window && Notification.permission === 'default') {
      try {
        await Notification.requestPermission();
      } catch {
        // Ignore denied notification prompt
      }
    }
  }, []);

  const triggerSimulatedCall = useCallback(
    (override?: { contactId: string | null; name: string; number: string; photoUrl: string | null }) => {
      stopCallAudioAndTimers();

      const selectedContact = contacts.find((c) => c.id === selectedContactId) || null;
      const caller = override || {
        contactId:
          selectedContactId === 'custom' || selectedContactId === 'unknown'
            ? null
            : selectedContact?.id || null,
        name:
          selectedContactId === 'unknown'
            ? 'Unknown Caller'
            : selectedContactId === 'custom'
              ? customName.trim() || 'Custom Caller'
              : selectedContact?.name || 'Rahul Verma',
        number:
          selectedContactId === 'unknown'
            ? '+91 91234 56789'
            : selectedContactId === 'custom'
              ? customNumber.trim() || '+91 98765 43210'
              : selectedContact?.phone || '+91 98765 43210',
        photoUrl:
          selectedContactId === 'unknown' || selectedContactId === 'custom'
            ? null
            : selectedContact?.photoUrl || null,
      };

      const spokenText = buildAnnouncementText(caller.name, caller.number, settings);
      const showPopup =
        settings.serviceEnabled &&
        settings.showOverlay &&
        settings.permissionsGranted.overlayDisplay;

      setElapsedSeconds(0);
      setActiveCall({
        contactId: caller.contactId,
        name: caller.name,
        number: caller.number,
        photoUrl: caller.photoUrl,
        startedAt: Date.now(),
        spokenText,
        isSpeaking: false,
        overlayVisible: showPopup,
      });

      elapsedTimerRef.current = window.setInterval(() => {
        setElapsedSeconds((sec) => sec + 1);
      }, 1000);

      if (!settings.serviceEnabled) {
        showToast('Announcer Service is OFF — call is silent.');
        return;
      }

      if (settings.useCustomRingtone && settings.customRingtoneSource !== 'none') {
        ringtonePlayer.start({
          source: settings.customRingtoneSource,
          builtinId: settings.builtinRingtoneId,
          fileUrl: uploadedAudioUrl,
          loop: true,
        });
      }

      const rate = progressToSpeechRate(settings.speechRateProgress);
      const sessionId = callSessionIdRef.current;

      // Schedule the next repeat strictly AFTER the full announcement (name + all 10 digits)
      // finishes speaking so long phone numbers are never cut off halfway.
      const speakOnce = () => {
        if (callSessionIdRef.current !== sessionId || !activeCallRef.current) return;
        ringtonePlayer.setDucked(true);
        speakAnnouncement(spokenText, settings.language, rate, {
          onStart: () => {
            if (callSessionIdRef.current !== sessionId) return;
            setActiveCall((prev) => (prev ? { ...prev, isSpeaking: true } : null));
          },
          onEnd: () => {
            if (callSessionIdRef.current !== sessionId) return;
            ringtonePlayer.setDucked(false);
            setActiveCall((prev) => (prev ? { ...prev, isSpeaking: false } : null));
            if (settings.repeatAnnouncement && activeCallRef.current) {
              repeatTimerRef.current = window.setTimeout(() => {
                repeatTimerRef.current = null;
                speakOnce();
              }, 2000);
            }
          },
          onError: () => {
            if (callSessionIdRef.current !== sessionId) return;
            ringtonePlayer.setDucked(false);
            setActiveCall((prev) => (prev ? { ...prev, isSpeaking: false } : null));
          },
        });
      };

      // Brief delay so ringtone begins cleanly before first announcement
      startDelayTimerRef.current = window.setTimeout(() => {
        startDelayTimerRef.current = null;
        speakOnce();
      }, 350);
    },
    [
      contacts,
      selectedContactId,
      customName,
      customNumber,
      settings,
      uploadedAudioUrl,
      stopCallAudioAndTimers,
      showToast,
    ]
  );

  const finishActiveCall = useCallback(
    (outcome: 'answered' | 'declined' | 'dismissed') => {
      const current = activeCallRef.current;
      stopCallAudioAndTimers();
      setActiveCall(null);
      setElapsedSeconds(0);

      if (current) {
        const entry: CallLogEntry = {
          id: `log-${Date.now()}`,
          callerName: current.name,
          callerNumber: current.number,
          photoUrl: current.photoUrl,
          spokenText: current.spokenText,
          language: settings.language,
          timestamp: new Date().toLocaleTimeString([], {
            hour: '2-digit',
            minute: '2-digit',
            second: '2-digit',
          }),
          outcome,
          ringtonePlayed:
            settings.serviceEnabled &&
            settings.useCustomRingtone &&
            settings.customRingtoneSource !== 'none',
        };
        setCallLogs((prev) => [entry, ...prev].slice(0, 30));
        showToast(
          outcome === 'answered'
            ? `Answered call from ${current.name}`
            : `Call from ${current.name} ended`
        );
      }
    },
    [settings, stopCallAudioAndTimers, showToast]
  );

  const handleDismissOverlayOnly = useCallback(() => {
    setActiveCall((prev) => (prev ? { ...prev, overlayVisible: false } : null));
  }, []);

  const handleAddContact = useCallback(
    (newContact: Omit<Contact, 'id'>) => {
      const created: Contact = {
        ...newContact,
        id: `contact-${Date.now()}`,
      };
      setContacts((prev) => [created, ...prev]);
      setSelectedContactId(created.id);
      showToast(`Saved ${created.name} to contacts.`);
    },
    [showToast]
  );

  const handleDeleteContact = useCallback(
    (id: string) => {
      setContacts((prev) => prev.filter((c) => c.id !== id));
      if (selectedContactId === id) {
        setSelectedContactId('unknown');
      }
      showToast('Contact removed.');
    },
    [selectedContactId, showToast]
  );

  const handleSimulateContactCall = useCallback(
    (contact: Contact) => {
      setSelectedContactId(contact.id);
      triggerSimulatedCall({
        contactId: contact.id,
        name: contact.name,
        number: contact.phone,
        photoUrl: contact.photoUrl,
      });
    },
    [triggerSimulatedCall]
  );

  const navItems: { id: ActiveTab; label: string }[] = [
    { id: 'studio', label: 'Announcer' },
    { id: 'contacts', label: 'Contacts' },
    { id: 'logs', label: 'Call Log' },
    { id: 'android', label: 'Android Source' },
  ];

  return (
    <div className="min-h-screen bg-[#F5F7FA] text-[#1A1C1E] flex flex-col">
      {/* Strict 3-Zone Top Bar Contract */}
      <header className="sticky top-0 z-30 bg-white/95 backdrop-blur-md border-b border-slate-200/90">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className="text-lg font-bold tracking-tight text-[#1A1C1E] whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-sky-600"
          >
            Call Announcer
          </button>

          {/* Zone 2: Clean Single-line Navigation Links */}
          <nav
            aria-label="Primary navigation"
            className="hidden md:flex items-center gap-7 text-sm font-medium"
          >
            {navItems.map((item) => {
              const isCurrent = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setActiveTab(item.id)}
                  className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    isCurrent
                      ? 'text-slate-950 border-sky-600 font-semibold'
                      : 'text-slate-600 border-transparent hover:text-slate-900'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: Single Primary Action CTA */}
          <div className="shrink-0">
            <button
              type="button"
              onClick={() =>
                activeCall ? finishActiveCall('declined') : triggerSimulatedCall()
              }
              className={`min-h-[40px] px-4 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600 ${
                activeCall
                  ? 'bg-red-600 hover:bg-red-700 text-white'
                  : 'bg-sky-600 hover:bg-sky-700 text-white'
              }`}
            >
              {activeCall ? 'Stop Call' : 'Simulate Call'}
            </button>
          </div>
        </div>
      </header>

      {/* Live Floating Incoming Call Overlay (SYSTEM_ALERT_WINDOW Simulation) */}
      <AnimatePresence>
        {activeCall && activeCall.overlayVisible && (
          <motion.div
            initial={{ opacity: 0, y: -28 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -28 }}
            transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
            className="fixed top-20 inset-x-0 z-50 px-4 pointer-events-none"
          >
            <div className="max-w-md mx-auto pointer-events-auto">
              <CallerOverlayBanner
                callerName={activeCall.name}
                callerNumber={activeCall.number}
                photoUrl={activeCall.photoUrl}
                isSpeaking={activeCall.isSpeaking}
                spokenText={activeCall.spokenText}
                showCallActions
                elapsedSeconds={elapsedSeconds}
                onDismissOverlay={handleDismissOverlayOnly}
                onAnswer={() => finishActiveCall('answered')}
                onDecline={() => finishActiveCall('declined')}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Content Container */}
      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {/* Clean Editorial Header */}
        <div className="mb-6 sm:mb-8 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
          <div>
            <h1 className="text-2xl sm:text-3xl font-bold tracking-tight text-[#1A1C1E]">
              Call Name &amp; Number Announcer
            </h1>
            <p className="text-sm text-slate-600 mt-1">
              Hindi &amp; English voice announcements · Custom ringtone playback · Caller photo popup · Android 14 source
            </p>
          </div>

          {toastMessage && (
            <div
              role="status"
              aria-live="polite"
              className="text-xs font-medium text-slate-800 bg-white border border-slate-200 rounded-xl px-3.5 py-2 shadow-sm shrink-0"
            >
              {toastMessage}
            </div>
          )}
        </div>

        {/* Tab Views */}
        {activeTab === 'studio' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-7">
              <SettingsPanel
                settings={settings}
                onUpdateSettings={updateSettings}
                onSelectAudioFile={handleSelectAudioFile}
                onSelectBuiltinRingtone={handleSelectBuiltinRingtone}
                onClearRingtone={handleClearRingtone}
                onPreviewRingtone={handlePreviewRingtone}
                onStopRingtonePreview={handleStopRingtonePreview}
                isPreviewingRingtone={isPreviewingRingtone}
                onTestVoice={handleTestVoice}
                isTestingVoice={isTestingVoice}
                onRequestBrowserNotification={handleRequestBrowserNotification}
                toastMessage={toastMessage}
              />
            </div>

            <div className="lg:col-span-5">
              <CallSimulatorPanel
                contacts={contacts}
                settings={settings}
                selectedContactId={selectedContactId}
                customName={customName}
                customNumber={customNumber}
                onSelectContact={setSelectedContactId}
                onChangeCustomName={setCustomName}
                onChangeCustomNumber={setCustomNumber}
                activeCall={activeCall}
                elapsedSeconds={elapsedSeconds}
                onTriggerCall={() => triggerSimulatedCall()}
                onAnswerCall={() => finishActiveCall('answered')}
                onDeclineCall={() => finishActiveCall('declined')}
                onDismissOverlayOnly={handleDismissOverlayOnly}
              />
            </div>
          </div>
        )}

        {activeTab === 'contacts' && (
          <ContactsAndLogsView
            mode="contacts"
            contacts={contacts}
            callLogs={callLogs}
            onAddContact={handleAddContact}
            onDeleteContact={handleDeleteContact}
            onSimulateContactCall={handleSimulateContactCall}
            onClearLogs={() => setCallLogs([])}
          />
        )}

        {activeTab === 'logs' && (
          <ContactsAndLogsView
            mode="logs"
            contacts={contacts}
            callLogs={callLogs}
            onAddContact={handleAddContact}
            onDeleteContact={handleDeleteContact}
            onSimulateContactCall={handleSimulateContactCall}
            onClearLogs={() => {
              setCallLogs([]);
              showToast('Call history cleared.');
            }}
          />
        )}

        {activeTab === 'android' && <AndroidCodeExplorer />}
      </main>

      {/* Mobile Compact Bottom Tab Bar (hidden on md+ desktop, <= 60px height) */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200"
      >
        <div className="grid grid-cols-4 h-15">
          <button
            type="button"
            onClick={() => setActiveTab('studio')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeTab === 'studio' ? 'text-sky-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Sliders className="w-5 h-5" aria-hidden="true" />
            <span>Announcer</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('contacts')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeTab === 'contacts' ? 'text-sky-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Users className="w-5 h-5" aria-hidden="true" />
            <span>Contacts</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('logs')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeTab === 'logs' ? 'text-sky-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <History className="w-5 h-5" aria-hidden="true" />
            <span>Log</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('android')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium cursor-pointer ${
              activeTab === 'android' ? 'text-sky-600 font-semibold' : 'text-slate-500'
            }`}
          >
            <Code2 className="w-5 h-5" aria-hidden="true" />
            <span>Android</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
