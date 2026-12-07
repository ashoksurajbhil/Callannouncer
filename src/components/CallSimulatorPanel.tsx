import { PhoneIncoming, PhoneOff, UserX, Volume2 } from 'lucide-react';
import { ActiveIncomingCall, AnnouncerSettings, Contact } from '../types/announcer';
import { buildAnnouncementText, progressToSpeechRate } from '../utils/announcerEngine';
import { CallerAvatar } from './CallerAvatar';
import { CallerOverlayBanner } from './CallerOverlayBanner';

interface CallSimulatorPanelProps {
  contacts: Contact[];
  settings: AnnouncerSettings;
  selectedContactId: string | 'custom' | 'unknown';
  customName: string;
  customNumber: string;
  onSelectContact: (id: string | 'custom' | 'unknown') => void;
  onChangeCustomName: (val: string) => void;
  onChangeCustomNumber: (val: string) => void;
  activeCall: ActiveIncomingCall | null;
  elapsedSeconds: number;
  onTriggerCall: () => void;
  onAnswerCall: () => void;
  onDeclineCall: () => void;
  onDismissOverlayOnly: () => void;
}

export function CallSimulatorPanel({
  contacts,
  settings,
  selectedContactId,
  customName,
  customNumber,
  onSelectContact,
  onChangeCustomName,
  onChangeCustomNumber,
  activeCall,
  elapsedSeconds,
  onTriggerCall,
  onAnswerCall,
  onDeclineCall,
  onDismissOverlayOnly,
}: CallSimulatorPanelProps) {
  const selectedContact = contacts.find((c) => c.id === selectedContactId) || null;

  const previewName =
    selectedContactId === 'unknown'
      ? 'Unknown Caller'
      : selectedContactId === 'custom'
        ? customName || 'Custom Caller'
        : selectedContact?.name || 'Rahul Verma';

  const previewNumber =
    selectedContactId === 'unknown'
      ? '+91 91234 56789'
      : selectedContactId === 'custom'
        ? customNumber || '+91 98765 43210'
        : selectedContact?.phone || '+91 98765 43210';

  const previewPhoto =
    selectedContactId === 'unknown' || selectedContactId === 'custom'
      ? null
      : selectedContact?.photoUrl || null;

  const previewScript = buildAnnouncementText(previewName, previewNumber, settings);
  const speechRate = progressToSpeechRate(settings.speechRateProgress);

  return (
    <div className="space-y-6 lg:sticky lg:top-24">
      {/* Live Overlay Preview & Call Trigger Stage */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-5">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="text-lg font-bold text-[#1A1C1E]">
              Live Incoming Call Simulator
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Preview overlay_caller.xml, voice announcement, and custom ringtone in real time
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500 whitespace-nowrap shrink-0 pt-1">
            {settings.language === 'hi' ? 'hi-IN' : 'en-IN'} · {speechRate.toFixed(1)}x
          </span>
        </div>

        {/* Live Overlay Stage */}
        <div className="rounded-2xl bg-slate-100/90 border border-slate-200/80 p-4 sm:p-5 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-500">
            <span>
              {activeCall
                ? activeCall.overlayVisible
                  ? 'Active Call Overlay'
                  : 'Overlay Dismissed (Call Still Ringing)'
                : 'Overlay Popup Preview'}
            </span>
            <span className="font-mono tabular-nums">
              {settings.showOverlay && settings.permissionsGranted.overlayDisplay
                ? 'Popup Enabled'
                : 'Popup Hidden'}
            </span>
          </div>

          {activeCall ? (
            activeCall.overlayVisible ? (
              <CallerOverlayBanner
                callerName={activeCall.name}
                callerNumber={activeCall.number}
                photoUrl={activeCall.photoUrl}
                isSpeaking={activeCall.isSpeaking}
                spokenText={activeCall.spokenText}
                showCallActions
                elapsedSeconds={elapsedSeconds}
                onDismissOverlay={onDismissOverlayOnly}
                onAnswer={onAnswerCall}
                onDecline={onDeclineCall}
              />
            ) : (
              <div className="rounded-xl bg-white border border-slate-200 p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-slate-900 truncate">
                    {activeCall.name}
                  </p>
                  <p className="text-xs text-slate-500 font-mono tabular-nums">
                    {activeCall.number} · Ringing without overlay
                  </p>
                </div>
                <button
                  type="button"
                  onClick={onDeclineCall}
                  className="min-h-[40px] px-3.5 py-2 rounded-lg bg-red-600 hover:bg-red-700 text-white text-xs font-semibold whitespace-nowrap shrink-0 cursor-pointer"
                >
                  End Call
                </button>
              </div>
            )
          ) : (
            <CallerOverlayBanner
              callerName={previewName}
              callerNumber={previewNumber}
              photoUrl={previewPhoto}
              spokenText={previewScript}
            />
          )}
        </div>

        {/* Spoken Phrase Script Preview */}
        <div className="space-y-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-700">
            <Volume2 className="w-3.5 h-3.5 text-sky-600" aria-hidden="true" />
            <span>Spoken Announcement Preview</span>
          </div>
          <p className="text-sm text-slate-800 bg-slate-50 border border-slate-200/80 rounded-xl px-3.5 py-2.5 leading-relaxed">
            “{previewScript}”
          </p>
        </div>

        {/* Primary Action Button */}
        {activeCall ? (
          <button
            type="button"
            onClick={onDeclineCall}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-500"
          >
            <PhoneOff className="w-4 h-4" aria-hidden="true" />
            <span>Stop Simulated Call</span>
          </button>
        ) : (
          <button
            type="button"
            onClick={onTriggerCall}
            className="w-full min-h-[48px] px-5 py-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-600"
          >
            <PhoneIncoming className="w-4 h-4" aria-hidden="true" />
            <span>Simulate Incoming Call</span>
          </button>
        )}

        {!settings.serviceEnabled && (
          <p className="text-xs text-amber-700 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2.5">
            Announcer Service is currently OFF. Incoming calls will ring silently without voice announcement or popup until you turn it ON.
          </p>
        )}
      </section>

      {/* Choose Caller to Simulate */}
      <section className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="text-base font-bold text-[#1A1C1E]">Select Test Caller</h3>
          <span className="text-xs text-slate-500">
            {contacts.length} saved · Unknown &amp; Custom
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {contacts.map((contact) => {
            const active = selectedContactId === contact.id;
            return (
              <button
                key={contact.id}
                type="button"
                onClick={() => onSelectContact(contact.id)}
                className={`min-h-[60px] p-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
                  active
                    ? 'bg-sky-50 border-sky-600'
                    : 'bg-white border-slate-200 hover:bg-slate-50'
                }`}
              >
                <CallerAvatar
                  name={contact.name}
                  photoUrl={contact.photoUrl}
                  sizeClass="w-10 h-10"
                />
                <div className="min-w-0 flex-1">
                  <div className="text-sm font-semibold text-slate-900 truncate">
                    {contact.name}
                  </div>
                  <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
                    {contact.phone}
                  </div>
                </div>
              </button>
            );
          })}

          {/* Unknown Number Preset */}
          <button
            type="button"
            onClick={() => onSelectContact('unknown')}
            className={`min-h-[60px] p-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              selectedContactId === 'unknown'
                ? 'bg-sky-50 border-sky-600'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-slate-100 text-slate-600 flex items-center justify-center shrink-0">
              <UserX className="w-5 h-5" aria-hidden="true" />
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                Unknown Caller
              </div>
              <div className="text-xs text-slate-500 font-mono tabular-nums truncate">
                +91 91234 56789
              </div>
            </div>
          </button>

          {/* Custom Caller Entry */}
          <button
            type="button"
            onClick={() => onSelectContact('custom')}
            className={`min-h-[60px] p-2.5 rounded-xl border text-left flex items-center gap-3 transition-colors cursor-pointer ${
              selectedContactId === 'custom'
                ? 'bg-sky-50 border-sky-600'
                : 'bg-white border-slate-200 hover:bg-slate-50'
            }`}
          >
            <div className="w-10 h-10 rounded-xl bg-slate-900 text-white flex items-center justify-center text-sm font-semibold shrink-0">
              +
            </div>
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold text-slate-900 truncate">
                Custom Number
              </div>
              <div className="text-xs text-slate-500 truncate">
                Type any name &amp; phone
              </div>
            </div>
          </button>
        </div>

        {selectedContactId === 'custom' && (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-slate-100">
            <div>
              <label htmlFor="sim-custom-name" className="block text-xs font-semibold text-slate-700 mb-1">
                Caller Name
              </label>
              <input
                id="sim-custom-name"
                type="text"
                value={customName}
                onChange={(e) => onChangeCustomName(e.target.value)}
                placeholder="e.g. Suresh Gupta"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
            <div>
              <label htmlFor="sim-custom-number" className="block text-xs font-semibold text-slate-700 mb-1">
                Phone Number
              </label>
              <input
                id="sim-custom-number"
                type="tel"
                value={customNumber}
                onChange={(e) => onChangeCustomNumber(e.target.value)}
                placeholder="+91 98765 43210"
                className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:border-sky-600 focus:outline-none"
              />
            </div>
          </div>
        )}
      </section>
    </div>
  );
}
