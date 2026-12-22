import type {BrowserProfile} from '../types/browser';

interface ProfileAvatarProps {
  profile: Pick<BrowserProfile, 'name' | 'color' | 'avatarUrl'>;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_CLASSES: Record<NonNullable<ProfileAvatarProps['size']>, string> = {
  xs: 'w-7 h-7 text-[12px]',
  sm: 'w-8 h-8 text-[13px]',
  md: 'w-10 h-10 text-[15px]',
  lg: 'w-12 h-12 text-[18px]',
};

export function isSafeAvatarDataUrl(url?: string): boolean {
  if (!url) return false;
  return /^data:image\/(?:png|jpeg|jpg|webp|gif);base64,/i.test(url);
}

export function ProfileAvatar({
  profile,
  size = 'md',
  className = '',
}: ProfileAvatarProps) {
  const sizeClass = SIZE_CLASSES[size];
  const initial = (profile.name?.[0] || 'D').toUpperCase();
  const safeSrc = isSafeAvatarDataUrl(profile.avatarUrl) ? profile.avatarUrl : null;

  if (safeSrc) {
    return (
      <img
        src={safeSrc}
        alt={profile.name}
        className={`${sizeClass} rounded-full object-cover shrink-0 bg-slate-200 dark:bg-[#232836] ${className}`}
      />
    );
  }

  return (
    <span
      style={{backgroundColor: profile.color || '#2563EB'}}
      className={`${sizeClass} rounded-full flex items-center justify-center text-white font-display font-semibold shrink-0 select-none ${className}`}
    >
      {initial}
    </span>
  );
}
