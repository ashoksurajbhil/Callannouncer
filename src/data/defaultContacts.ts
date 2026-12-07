import { Contact } from '../types/announcer';

export const DEFAULT_CONTACTS: Contact[] = [
  {
    id: 'contact-anita',
    name: 'Maa (Anita Desai)',
    phone: '+91 98765 43210',
    relation: 'Family',
    photoUrl: '/src/assets/images/caller_anita_desai_1796652024500.jpg',
  },
  {
    id: 'contact-priya',
    name: 'Priya Sharma',
    phone: '+91 98201 64528',
    relation: 'Friend',
    photoUrl: '/src/assets/images/caller_priya_sharma_1796652015900.jpg',
  },
  {
    id: 'contact-rahul',
    name: 'Rahul Verma',
    phone: '+91 97114 82039',
    relation: 'Colleague',
    photoUrl: '/src/assets/images/caller_rahul_verma_1796652019805.jpg',
  },
  {
    id: 'contact-vikram',
    name: 'Vikram Patel',
    phone: '+91 99802 51347',
    relation: 'Work',
    photoUrl: '/src/assets/images/caller_vikram_patel_1796652024700.jpg',
  },
];

export const BUILTIN_RINGTONES: {
  id: 'classic-chime' | 'soft-marimba' | 'clear-bell';
  label: string;
  hindiLabel: string;
  durationLabel: string;
}[] = [
  {
    id: 'classic-chime',
    label: 'Classic Chime (Built-in)',
    hindiLabel: 'क्लासिक चाइम',
    durationLabel: 'Warm two-tone',
  },
  {
    id: 'soft-marimba',
    label: 'Soft Marimba (Built-in)',
    hindiLabel: 'सॉफ्ट मरिंबा',
    durationLabel: 'Melodic pulse',
  },
  {
    id: 'clear-bell',
    label: 'Clear Bell (Built-in)',
    hindiLabel: 'क्लियर बेल',
    durationLabel: 'Crisp phone ring',
  },
];
