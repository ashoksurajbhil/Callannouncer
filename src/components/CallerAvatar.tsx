import { useState } from 'react';
import { User } from 'lucide-react';

interface CallerAvatarProps {
  name: string;
  photoUrl: string | null;
  sizeClass?: string;
  darkSurface?: boolean;
}

export function CallerAvatar({
  name,
  photoUrl,
  sizeClass = 'w-14 h-14',
  darkSurface = false,
}: CallerAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  const initials = name
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() || '')
    .join('');

  if (photoUrl && !imgFailed) {
    return (
      <img
        src={photoUrl}
        alt={`${name} caller portrait`}
        referrerPolicy="no-referrer"
        onError={() => setImgFailed(true)}
        className={`${sizeClass} rounded-xl object-cover shrink-0 ${
          darkSurface ? 'bg-slate-700 ring-1 ring-slate-600' : 'bg-slate-200 ring-1 ring-slate-200'
        }`}
      />
    );
  }

  return (
    <div
      aria-label={`${name} avatar`}
      className={`${sizeClass} rounded-xl shrink-0 flex items-center justify-center font-semibold select-none ${
        darkSurface
          ? 'bg-slate-700 text-sky-300 ring-1 ring-slate-600'
          : 'bg-slate-100 text-slate-600 ring-1 ring-slate-200'
      }`}
    >
      {initials ? (
        <span className="text-base tracking-tight">{initials}</span>
      ) : (
        <User className="w-6 h-6" aria-hidden="true" />
      )}
    </div>
  );
}
