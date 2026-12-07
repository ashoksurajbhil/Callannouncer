export type AnnouncerLanguage = 'hi' | 'en';

export type BuiltinRingtoneId = 'classic-chime' | 'soft-marimba' | 'clear-bell';

export interface AnnouncerSettings {
  serviceEnabled: boolean;
  permissionsGranted: {
    phoneContactsMedia: boolean;
    overlayDisplay: boolean;
  };
  useCustomRingtone: boolean;
  customRingtoneName: string;
  customRingtoneSource: 'none' | 'builtin' | 'file';
  builtinRingtoneId: BuiltinRingtoneId;
  announceName: boolean;
  announceNumber: boolean;
  showOverlay: boolean;
  language: AnnouncerLanguage;
  speechRateProgress: number; // 0..15 => 0.5x to 2.0x (matches Android SeekBar max="15" default="5")
  repeatAnnouncement: boolean;
}

export interface Contact {
  id: string;
  name: string;
  phone: string;
  relation: string;
  photoUrl: string | null;
}

export interface CallLogEntry {
  id: string;
  callerName: string;
  callerNumber: string;
  photoUrl: string | null;
  spokenText: string;
  language: AnnouncerLanguage;
  timestamp: string;
  outcome: 'answered' | 'declined' | 'dismissed';
  ringtonePlayed: boolean;
}

export interface ActiveIncomingCall {
  contactId: string | null;
  name: string;
  number: string;
  photoUrl: string | null;
  startedAt: number;
  spokenText: string;
  isSpeaking: boolean;
  overlayVisible: boolean;
}

export const DEFAULT_SETTINGS: AnnouncerSettings = {
  serviceEnabled: true,
  permissionsGranted: {
    phoneContactsMedia: true,
    overlayDisplay: true,
  },
  useCustomRingtone: true,
  customRingtoneName: 'Classic Chime (Built-in)',
  customRingtoneSource: 'builtin',
  builtinRingtoneId: 'classic-chime',
  announceName: true,
  announceNumber: true,
  showOverlay: true,
  language: 'hi',
  speechRateProgress: 5, // 1.0x
  repeatAnnouncement: true,
};
