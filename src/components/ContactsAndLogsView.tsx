import { FormEvent, useRef, useState } from 'react';
import { PhoneIncoming, Plus, Trash2, Upload } from 'lucide-react';
import { CallLogEntry, Contact } from '../types/announcer';
import { CallerAvatar } from './CallerAvatar';

interface ContactsAndLogsViewProps {
  mode: 'contacts' | 'logs';
  contacts: Contact[];
  callLogs: CallLogEntry[];
  onAddContact: (contact: Omit<Contact, 'id'>) => void;
  onDeleteContact: (id: string) => void;
  onSimulateContactCall: (contact: Contact) => void;
  onClearLogs: () => void;
}

export function ContactsAndLogsView({
  mode,
  contacts,
  callLogs,
  onAddContact,
  onDeleteContact,
  onSimulateContactCall,
  onClearLogs,
}: ContactsAndLogsViewProps) {
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [relation, setRelation] = useState('Personal');
  const [photoPreview, setPhotoPreview] = useState<string | null>(null);
  const photoInputRef = useRef<HTMLInputElement | null>(null);

  const handlePhotoUpload = (file: File | undefined) => {
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setPhotoPreview(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim() || !phone.trim()) return;
    onAddContact({
      name: name.trim(),
      phone: phone.trim(),
      relation: relation.trim() || 'Personal',
      photoUrl: photoPreview,
    });
    setName('');
    setPhone('');
    setRelation('Personal');
    setPhotoPreview(null);
  };

  if (mode === 'logs') {
    return (
      <section className="bg-white rounded-2xl border border-slate-200/90 p-6 space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-bold text-[#1A1C1E]">Recent Announced Calls</h2>
            <p className="text-sm text-slate-500 mt-0.5">
              History of simulated incoming calls, spoken phrases, and outcomes
            </p>
          </div>
          {callLogs.length > 0 && (
            <button
              type="button"
              onClick={onClearLogs}
              className="min-h-[42px] px-4 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer"
            >
              Clear History
            </button>
          )}
        </div>

        {callLogs.length === 0 ? (
          <div className="py-14 text-center border border-dashed border-slate-200 rounded-2xl bg-slate-50/50">
            <p className="text-sm font-semibold text-slate-800">No announced calls recorded yet</p>
            <p className="text-xs text-slate-500 mt-1">
              Click Simulate Call in the top bar to test voice announcement and overlay logging.
            </p>
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {callLogs.map((entry) => (
              <div
                key={entry.id}
                className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
              >
                <div className="flex items-start gap-3.5 min-w-0">
                  <CallerAvatar
                    name={entry.callerName}
                    photoUrl={entry.photoUrl}
                    sizeClass="w-11 h-11"
                  />
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5">
                      <span className="text-sm font-bold text-slate-900">
                        {entry.callerName}
                      </span>
                      <span aria-hidden="true" className="text-slate-300">·</span>
                      <span className="text-xs font-mono tabular-nums text-slate-600">
                        {entry.callerNumber}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      “{entry.spokenText}”
                    </p>
                    <div className="flex flex-wrap items-center gap-x-2 text-[11px] text-slate-500 mt-1">
                      <span>{entry.language === 'hi' ? 'Hindi' : 'English'}</span>
                      <span aria-hidden="true">·</span>
                      <span>
                        {entry.outcome === 'answered'
                          ? 'Answered'
                          : entry.outcome === 'declined'
                            ? 'Declined'
                            : 'Dismissed'}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span>{entry.ringtonePlayed ? 'Ringtone played' : 'Silent ring'}</span>
                    </div>
                  </div>
                </div>
                <div className="text-xs font-mono tabular-nums text-slate-400 shrink-0 self-end sm:self-center">
                  {entry.timestamp}
                </div>
              </div>
            ))}
          </div>
        )}
      </section>
    );
  }

  return (
    <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
      {/* Saved Contacts Directory */}
      <section className="lg:col-span-7 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div>
            <h2 className="text-xl font-bold text-[#1A1C1E]">Saved Contacts</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Used for caller name lookup and photo display on the incoming call overlay
            </p>
          </div>
          <span className="text-xs font-mono tabular-nums text-slate-500">
            {contacts.length} total
          </span>
        </div>

        <div className="divide-y divide-slate-100">
          {contacts.map((contact) => (
            <div
              key={contact.id}
              className="py-3.5 flex items-center justify-between gap-3"
            >
              <div className="flex items-center gap-3.5 min-w-0">
                <CallerAvatar
                  name={contact.name}
                  photoUrl={contact.photoUrl}
                  sizeClass="w-12 h-12"
                />
                <div className="min-w-0">
                  <div className="text-sm font-bold text-slate-900 truncate">
                    {contact.name}
                  </div>
                  <div className="flex items-center gap-2 text-xs text-slate-500 mt-0.5">
                    <span className="font-mono tabular-nums">{contact.phone}</span>
                    <span aria-hidden="true">·</span>
                    <span>{contact.relation}</span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => onSimulateContactCall(contact)}
                  className="min-h-[40px] px-3.5 py-2 rounded-xl bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer"
                >
                  <PhoneIncoming className="w-3.5 h-3.5" aria-hidden="true" />
                  <span>Test Call</span>
                </button>
                <button
                  type="button"
                  onClick={() => onDeleteContact(contact.id)}
                  aria-label={`Delete ${contact.name}`}
                  className="min-w-[40px] min-h-[40px] rounded-xl text-slate-400 hover:text-red-600 hover:bg-red-50 flex items-center justify-center transition-colors cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" aria-hidden="true" />
                </button>
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Add New Contact Form */}
      <section className="lg:col-span-5 bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 space-y-4">
        <div>
          <h3 className="text-lg font-bold text-[#1A1C1E]">Add Contact Photo &amp; Number</h3>
          <p className="text-xs text-slate-500 mt-0.5">
            Test how custom caller photos appear inside overlay_caller.xml
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4">
            <CallerAvatar
              name={name || 'New Contact'}
              photoUrl={photoPreview}
              sizeClass="w-16 h-16"
            />
            <div className="space-y-1.5">
              <input
                ref={photoInputRef}
                type="file"
                accept="image/*"
                className="hidden"
                onChange={(e) => handlePhotoUpload(e.target.files?.[0])}
              />
              <button
                type="button"
                onClick={() => photoInputRef.current?.click()}
                className="min-h-[40px] px-3.5 py-2 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Upload Caller Photo</span>
              </button>
              <p className="text-[11px] text-slate-500">Optional JPG/PNG square portrait</p>
            </div>
          </div>

          <div>
            <label htmlFor="new-contact-name" className="block text-xs font-semibold text-slate-700 mb-1">
              Caller Name
            </label>
            <input
              id="new-contact-name"
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g. Amit Kumar"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="new-contact-phone" className="block text-xs font-semibold text-slate-700 mb-1">
              Phone Number
            </label>
            <input
              id="new-contact-phone"
              type="tel"
              required
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="+91 98111 22334"
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm font-mono text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <div>
            <label htmlFor="new-contact-relation" className="block text-xs font-semibold text-slate-700 mb-1">
              Label
            </label>
            <input
              id="new-contact-relation"
              type="text"
              value={relation}
              onChange={(e) => setRelation(e.target.value)}
              placeholder="Family, Work, Friend..."
              className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-sky-600 focus:outline-none"
            />
          </div>

          <button
            type="submit"
            className="w-full min-h-[46px] px-4 py-2.5 rounded-xl bg-slate-900 hover:bg-slate-800 text-white text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
          >
            <Plus className="w-4 h-4" aria-hidden="true" />
            <span>Save Contact</span>
          </button>
        </form>
      </section>
    </div>
  );
}
