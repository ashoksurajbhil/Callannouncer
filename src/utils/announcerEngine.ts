import { AnnouncerLanguage, AnnouncerSettings, BuiltinRingtoneId } from '../types/announcer';

/**
 * Converts Android SeekBar progress (0..15) into TTS speech rate (0.5x..2.0x).
 */
export function progressToSpeechRate(progress: number): number {
  const clamped = Math.max(0, Math.min(15, progress));
  return Number((0.5 + clamped * 0.1).toFixed(1));
}

const HINDI_DIGIT_WORDS: Record<string, string> = {
  '0': 'शून्य',
  '1': 'एक',
  '2': 'दो',
  '3': 'तीन',
  '4': 'चार',
  '5': 'पाँच',
  '6': 'छह',
  '7': 'सात',
  '8': 'आठ',
  '9': 'नौ',
};

let cachedVoices: SpeechSynthesisVoice[] = [];
let activeUtterance: SpeechSynthesisUtterance | null = null;
let speakDelayTimer: number | null = null;

function refreshVoices(): SpeechSynthesisVoice[] {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return [];
  const loaded = window.speechSynthesis.getVoices();
  if (loaded.length > 0) {
    cachedVoices = loaded;
  }
  return cachedVoices;
}

if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
  refreshVoices();
  window.speechSynthesis.addEventListener?.('voiceschanged', refreshVoices);
}

/**
 * Formats a phone number so TTS speaks every single digit clearly in the active language.
 * In Hindi mode, emits pure Devanagari digit words so Hindi TTS never switches to
 * garbled English pronunciation or merges digits into multi-digit numbers.
 */
export function formatPhoneForSpeech(
  phone: string,
  language: AnnouncerLanguage = 'hi'
): string {
  const digitsOnly = phone.replace(/[^\d]/g, '');
  if (!digitsOnly) return '';

  // Drop leading country code 91 if 12 digits so local 10 digits read cleanly
  const localDigits =
    digitsOnly.length === 12 && digitsOnly.startsWith('91')
      ? digitsOnly.slice(2)
      : digitsOnly;

  const mapDigit = (d: string) =>
    language === 'hi' ? HINDI_DIGIT_WORDS[d] ?? d : d;

  const firstHalf = localDigits.slice(0, 5).split('').map(mapDigit).join(', ');
  const secondHalf = localDigits.slice(5).split('').map(mapDigit).join(', ');

  if (!secondHalf) return firstHalf;
  return language === 'hi'
    ? `${firstHalf}। ${secondHalf}`
    : `${firstHalf}. ${secondHalf}`;
}

/**
 * Builds the spoken call announcement matching Android AnnouncerService logic.
 */
export function buildAnnouncementText(
  callerName: string,
  callerNumber: string,
  settings: Pick<AnnouncerSettings, 'announceName' | 'announceNumber' | 'language'>
): string {
  const cleanName = callerName.trim();
  const isUnknown = !cleanName || cleanName.toLowerCase() === 'unknown caller';
  const spokenDigits = formatPhoneForSpeech(callerNumber, settings.language);

  if (settings.language === 'hi') {
    const parts: string[] = [];
    if (settings.announceName) {
      if (isUnknown) {
        parts.push('अज्ञात नंबर से कॉल आ रहा है');
      } else {
        parts.push(`${cleanName} का कॉल आ रहा है`);
      }
    }
    if (settings.announceNumber && spokenDigits) {
      parts.push(`नंबर है ${spokenDigits}`);
    }
    if (parts.length === 0) {
      return 'इनकमिंग कॉल आ रहा है';
    }
    return parts.join('। ');
  }

  const parts: string[] = [];
  if (settings.announceName) {
    if (isUnknown) {
      parts.push('Incoming call from an unknown number');
    } else {
      parts.push(`Incoming call from ${cleanName}`);
    }
  }
  if (settings.announceNumber && spokenDigits) {
    parts.push(`Number ${spokenDigits}`);
  }
  if (parts.length === 0) {
    return 'Incoming call';
  }
  return parts.join('. ');
}

function selectPreferredVoice(language: AnnouncerLanguage): SpeechSynthesisVoice | null {
  const voices = refreshVoices();
  if (!voices.length) return null;

  if (language === 'hi') {
    // Strictly select a genuine Hindi voice. Never fall back to an English voice
    // object on Devanagari text, which causes garbled English pronunciation.
    const hindiVoices = voices.filter((v) =>
      v.lang.toLowerCase().replace('_', '-').startsWith('hi')
    );
    if (!hindiVoices.length) return null;

    return (
      hindiVoices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'hi-in' && /google|microsoft|lekha|swara|madhur/i.test(v.name)) ||
      hindiVoices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'hi-in') ||
      hindiVoices[0]
    );
  }

  const englishVoices = voices.filter((v) =>
    v.lang.toLowerCase().replace('_', '-').startsWith('en')
  );
  if (!englishVoices.length) return null;

  return (
    englishVoices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'en-in') ||
    englishVoices.find((v) => v.lang.toLowerCase().replace('_', '-') === 'en-us') ||
    englishVoices[0]
  );
}

export function speakAnnouncement(
  text: string,
  language: AnnouncerLanguage,
  rate: number,
  callbacks?: {
    onStart?: () => void;
    onEnd?: () => void;
    onError?: () => void;
  }
): boolean {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    callbacks?.onError?.();
    return false;
  }

  try {
    if (speakDelayTimer !== null) {
      window.clearTimeout(speakDelayTimer);
      speakDelayTimer = null;
    }

    const wasSpeaking = window.speechSynthesis.speaking || window.speechSynthesis.pending;
    if (wasSpeaking) {
      window.speechSynthesis.cancel();
    }

    const launch = () => {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.lang = language === 'hi' ? 'hi-IN' : 'en-IN';
      utterance.rate = Math.max(0.5, Math.min(2.0, rate));
      utterance.pitch = 1.0;

      const voice = selectPreferredVoice(language);
      if (voice) {
        utterance.voice = voice;
        utterance.lang = voice.lang;
      }

      // Hold a module reference so browser GC cannot prematurely discard the utterance
      // and silence onend halfway through a 10-digit phone number.
      activeUtterance = utterance;

      let settled = false;
      utterance.onstart = () => {
        callbacks?.onStart?.();
      };
      utterance.onend = () => {
        if (settled) return;
        settled = true;
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
        callbacks?.onEnd?.();
      };
      utterance.onerror = () => {
        if (settled) return;
        settled = true;
        if (activeUtterance === utterance) {
          activeUtterance = null;
        }
        callbacks?.onError?.();
      };

      window.speechSynthesis.speak(utterance);
    };

    // Short tick after cancel() prevents Chrome from dropping the queued utterance
    if (wasSpeaking) {
      speakDelayTimer = window.setTimeout(() => {
        speakDelayTimer = null;
        launch();
      }, 60);
    } else {
      launch();
    }

    return true;
  } catch {
    callbacks?.onError?.();
    return false;
  }
}

export function stopSpeech(): void {
  if (speakDelayTimer !== null) {
    window.clearTimeout(speakDelayTimer);
    speakDelayTimer = null;
  }
  activeUtterance = null;
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

/**
 * Manages both uploaded custom audio files and built-in Web Audio synthesized ringtones
 * with smooth volume ducking while voice announcements are playing.
 */
class RingtonePlayer {
  private audioEl: HTMLAudioElement | null = null;
  private audioCtx: AudioContext | null = null;
  private synthTimer: number | null = null;
  private isDucked = false;
  private active = false;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    if (!Ctx) return null;
    if (!this.audioCtx) {
      this.audioCtx = new Ctx();
    }
    if (this.audioCtx.state === 'suspended') {
      void this.audioCtx.resume();
    }
    return this.audioCtx;
  }

  private playSynthPattern(preset: BuiltinRingtoneId): void {
    const ctx = this.ensureContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const volume = this.isDucked ? 0.045 : 0.16;

    const triggerNote = (
      freq: number,
      startOffset: number,
      duration: number,
      type: OscillatorType
    ) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, now + startOffset);

      gain.gain.setValueAtTime(0.0001, now + startOffset);
      gain.gain.exponentialRampToValueAtTime(volume, now + startOffset + 0.02);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + startOffset + duration);

      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(now + startOffset);
      osc.stop(now + startOffset + duration + 0.03);
    };

    if (preset === 'classic-chime') {
      triggerNote(587.33, 0.0, 0.32, 'sine'); // D5
      triggerNote(880.0, 0.18, 0.45, 'sine'); // A5
      triggerNote(587.33, 0.72, 0.32, 'sine'); // D5
      triggerNote(880.0, 0.9, 0.5, 'sine'); // A5
    } else if (preset === 'soft-marimba') {
      triggerNote(523.25, 0.0, 0.22, 'triangle'); // C5
      triggerNote(659.25, 0.16, 0.22, 'triangle'); // E5
      triggerNote(783.99, 0.32, 0.28, 'triangle'); // G5
      triggerNote(1046.5, 0.5, 0.45, 'triangle'); // C6
    } else {
      // clear-bell
      triggerNote(740.0, 0.0, 0.16, 'sine');
      triggerNote(987.77, 0.14, 0.16, 'sine');
      triggerNote(740.0, 0.32, 0.16, 'sine');
      triggerNote(987.77, 0.46, 0.26, 'sine');
    }
  }

  start(options: {
    source: 'none' | 'builtin' | 'file';
    builtinId: BuiltinRingtoneId;
    fileUrl: string | null;
    loop?: boolean;
  }): void {
    this.stop();
    if (options.source === 'none') return;
    this.active = true;

    if (options.source === 'file' && options.fileUrl) {
      const audio = new Audio(options.fileUrl);
      audio.loop = options.loop ?? true;
      audio.volume = this.isDucked ? 0.18 : 0.75;
      this.audioEl = audio;
      void audio.play().catch(() => {
        // Fallback to classic chime if uploaded file cannot play
        this.playSynthPattern('classic-chime');
      });
      return;
    }

    this.playSynthPattern(options.builtinId);
    if (options.loop ?? true) {
      this.synthTimer = window.setInterval(() => {
        if (this.active) {
          this.playSynthPattern(options.builtinId);
        }
      }, 2200);
    }
  }

  setDucked(ducked: boolean): void {
    this.isDucked = ducked;
    if (this.audioEl) {
      this.audioEl.volume = ducked ? 0.18 : 0.75;
    }
  }

  stop(): void {
    this.active = false;
    if (this.synthTimer !== null) {
      window.clearInterval(this.synthTimer);
      this.synthTimer = null;
    }
    if (this.audioEl) {
      this.audioEl.pause();
      this.audioEl.currentTime = 0;
      this.audioEl = null;
    }
  }
}

export const ringtonePlayer = new RingtonePlayer();
