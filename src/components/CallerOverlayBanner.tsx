import { Phone, PhoneOff, Volume2, X } from 'lucide-react';
import { CallerAvatar } from './CallerAvatar';

interface CallerOverlayBannerProps {
  callerName: string;
  callerNumber: string;
  photoUrl: string | null;
  isSpeaking?: boolean;
  spokenText?: string;
  showCallActions?: boolean;
  onDismissOverlay?: () => void;
  onAnswer?: () => void;
  onDecline?: () => void;
  elapsedSeconds?: number;
}

function formatElapsed(sec: number): string {
  const m = Math.floor(sec / 60);
  const s = sec % 60;
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function CallerOverlayBanner({
  callerName,
  callerNumber,
  photoUrl,
  isSpeaking = false,
  spokenText,
  showCallActions = false,
  onDismissOverlay,
  onAnswer,
  onDecline,
  elapsedSeconds = 0,
}: CallerOverlayBannerProps) {
  return (
    <div
      role="region"
      aria-label="Incoming call overlay"
      className="w-full bg-[#1E293B] text-white rounded-2xl shadow-xl shadow-slate-900/20 border border-slate-700/80 overflow-hidden"
    >
      {/* Main row faithfully matching overlay_caller.xml */}
      <div className="flex items-center gap-3.5 p-4">
        <CallerAvatar
          name={callerName || 'Unknown Caller'}
          photoUrl={photoUrl}
          sizeClass="w-[58px] h-[58px]"
          darkSurface
        />

        <div className="min-w-0 flex-1">
          <div className="flex items-center gap-2 text-[11px] font-semibold tracking-wider text-[#38BDF8]">
            <span>INCOMING CALL</span>
            {showCallActions && (
              <>
                <span aria-hidden="true" className="text-slate-500">·</span>
                <span className="font-mono tabular-nums text-slate-300">
                  {formatElapsed(elapsedSeconds)}
                </span>
              </>
            )}
          </div>
          <p className="text-[19px] font-bold text-white leading-tight truncate mt-0.5">
            {callerName.trim() || 'Unknown Caller'}
          </p>
          <p className="text-[15px] text-[#CBD5E1] font-mono tabular-nums truncate mt-0.5">
            {callerNumber.trim() || 'Private Number'}
          </p>
        </div>

        {onDismissOverlay && (
          <button
            type="button"
            onClick={onDismissOverlay}
            aria-label="Close caller overlay"
            title="Close overlay (btnCloseOverlay)"
            className="min-w-[44px] min-h-[44px] w-11 h-11 rounded-xl bg-[#EF4444] hover:bg-red-600 active:scale-95 text-white flex items-center justify-center transition-all shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-sky-400"
          >
            <X className="w-5 h-5" aria-hidden="true" />
          </button>
        )}
      </div>

      {/* Live voice readout strip */}
      {spokenText && (
        <div className="px-4 py-2.5 bg-slate-900/60 border-t border-slate-700/70 flex items-center gap-2.5 text-xs text-slate-200">
          <Volume2
            className={`w-4 h-4 shrink-0 ${isSpeaking ? 'text-sky-400' : 'text-slate-400'}`}
            aria-hidden="true"
          />
          <p className="truncate leading-relaxed">
            <span className="text-slate-400 mr-1.5">
              {isSpeaking ? 'Speaking:' : 'Announcement:'}
            </span>
            <span className="text-white font-medium">{spokenText}</span>
          </p>
        </div>
      )}

      {/* Optional live call answer/decline controls */}
      {showCallActions && (
        <div className="px-4 py-3 bg-slate-900/80 border-t border-slate-700/70 grid grid-cols-2 gap-3">
          <button
            type="button"
            onClick={onDecline}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-red-600 hover:bg-red-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-red-400"
          >
            <PhoneOff className="w-4 h-4" aria-hidden="true" />
            <span>Decline</span>
          </button>
          <button
            type="button"
            onClick={onAnswer}
            className="min-h-[44px] px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-sm font-semibold flex items-center justify-center gap-2 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-400"
          >
            <Phone className="w-4 h-4" aria-hidden="true" />
            <span>Answer</span>
          </button>
        </div>
      )}
    </div>
  );
}
