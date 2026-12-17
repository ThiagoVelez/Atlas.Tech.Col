import React from 'react';
import { imageUrl, type Profile } from '../utils/profile';

/**
 * Foto de perfil redonda. Sin foto: la inicial del nombre sobre un mosaico de píxeles verdes (la firma
 * visual del sitio: pixel art con vidrio).
 */
export const ProfileAvatar: React.FC<{
  profile: Pick<Profile, 'username' | 'display_name' | 'avatar_path'> | null | undefined;
  size?: number;
  className?: string;
}> = ({ profile, size = 32, className = '' }) => {
  const src = imageUrl('avatars', profile?.avatar_path);
  const letter = ((profile?.display_name.trim() || profile?.username || '?')[0] ?? '?').toUpperCase();
  return (
    <span
      className={`relative inline-flex shrink-0 items-center justify-center overflow-hidden rounded-full bg-emerald-50 ${className}`}
      style={{ width: size, height: size }}
      aria-hidden="true"
    >
      {src ? (
        <img src={src} alt="" width={size} height={size} loading="lazy" decoding="async" className="h-full w-full object-cover" />
      ) : (
        <>
          <span className="pixel-tile absolute inset-0 opacity-70" />
          <span className="relative font-display font-extrabold text-brand-emeraldDark" style={{ fontSize: Math.max(11, size * 0.42) }}>
            {letter}
          </span>
        </>
      )}
    </span>
  );
};

export default ProfileAvatar;
