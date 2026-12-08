import { APP_IMAGES, AVATAR_OPTIONS } from '../data/campaignData';
import type { AvatarId } from '../types';

interface AvatarBadgeProps {
  avatarId: AvatarId;
  size?: 'sm' | 'md' | 'lg';
}

export function AvatarBadge({ avatarId, size = 'md' }: AvatarBadgeProps) {
  const opt = AVATAR_OPTIONS.find((a) => a.id === avatarId) ?? AVATAR_OPTIONS[0];
  const dims =
    size === 'sm' ? 'w-8 h-8 text-xs' : size === 'lg' ? 'w-16 h-16 text-lg' : 'w-10 h-10 text-sm';

  if (avatarId === 'byte') {
    return (
      <div
        className={`${dims} rounded-xl overflow-hidden border border-cyan-400/40 shrink-0 bg-[#0c1a33] flex items-center justify-center`}
      >
        <img
          src={APP_IMAGES.robotByte}
          alt="Byte Robot Avatar"
          referrerPolicy="no-referrer"
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      className={`${dims} rounded-xl shrink-0 flex items-center justify-center font-display font-bold border`}
      style={{
        backgroundColor: opt.bg,
        color: opt.color,
        borderColor: `${opt.color}55`,
      }}
      aria-label={opt.label}
    >
      {opt.initials}
    </div>
  );
}
