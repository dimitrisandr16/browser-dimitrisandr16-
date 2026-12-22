import {useRef, useState, type ChangeEvent, type FormEvent} from 'react';
import {
  Camera,
  Check,
  ExternalLink,
  Plus,
  RotateCcw,
  ShieldCheck,
  UserCheck,
  X,
} from 'lucide-react';
import type {BrowserProfile} from '../types/browser';
import {SiteIcon} from './SiteIcon';
import {ProfileAvatar} from './ProfileAvatar';

interface AccountModalProps {
  profiles: BrowserProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string, email: string, color: string) => void;
  onUpdateProfile: (id: string, patch: Partial<Pick<BrowserProfile, 'name' | 'email' | 'color' | 'avatarUrl'>>) => void;
  onRemoveProfile: (id: string) => void;
  onOpenMail: () => void;
  onOpenAdmin: () => void;
  onClose: () => void;
}

const AVATAR_COLORS = [
  '#2563EB',
  '#059669',
  '#EA4335',
  '#0078D4',
  '#D97706',
  '#7C3AED',
  '#334155',
];

function resizeImageToAvatarDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('Please choose an image file (PNG, JPG, WebP, or GIF).'));
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      reject(new Error('Image must be 5 MB or smaller.'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Could not read the selected image.'));
    reader.onload = () => {
      const src = typeof reader.result === 'string' ? reader.result : '';
      if (!src) {
        reject(new Error('Could not load the selected image.'));
        return;
      }
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image file.'));
      img.onload = () => {
        const size = 128;
        const canvas = document.createElement('canvas');
        canvas.width = size;
        canvas.height = size;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Could not process image.'));
          return;
        }
        const minSide = Math.min(img.width, img.height);
        const sx = (img.width - minSide) / 2;
        const sy = (img.height - minSide) / 2;
        ctx.drawImage(img, sx, sy, minSide, minSide, 0, 0, size, size);
        resolve(canvas.toDataURL('image/jpeg', 0.85));
      };
      img.src = src;
    };
    reader.readAsDataURL(file);
  });
}

export function AccountModal({
  profiles,
  activeProfileId,
  onSelectProfile,
  onAddProfile,
  onUpdateProfile,
  onRemoveProfile,
  onOpenMail,
  onOpenAdmin,
  onClose,
}: AccountModalProps) {
  const [showCreate, setShowCreate] = useState(false);
  const [showAvatarEditor, setShowAvatarEditor] = useState(false);
  const [avatarError, setAvatarError] = useState('');
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [color, setColor] = useState(AVATAR_COLORS[0]);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const active = profiles.find((p) => p.id === activeProfileId) ?? profiles[0];
  const isAdminProfile =
    active?.name.trim().toLowerCase() === 'dimitrisandr16' ||
    active?.email.trim().toLowerCase() === 'dimitris.andritsos16@hotmail.com';

  const handleCreate = (e: FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onAddProfile(name.trim(), email.trim(), color);
    setName('');
    setEmail('');
    setShowCreate(false);
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !active) return;
    setAvatarError('');
    try {
      const dataUrl = await resizeImageToAvatarDataUrl(file);
      onUpdateProfile(active.id, {avatarUrl: dataUrl});
    } catch (err) {
      setAvatarError(err instanceof Error ? err.message : 'Could not update profile icon.');
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-start justify-end p-4 pt-16 bg-slate-950/25 backdrop-blur-[1px]"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-[348px] rounded-2xl bg-white dark:bg-[#191D26] border border-slate-200 dark:border-[#2C313E] shadow-2xl overflow-hidden"
      >
        {/* Active account header */}
        <div className="p-5 pb-4 bg-[#F7F9FC] dark:bg-[#151820] border-b border-slate-200/80 dark:border-[#242834]">
          <div className="flex items-start justify-between gap-2">
            <div className="flex items-center gap-3 min-w-0">
              <button
                type="button"
                onClick={() => setShowAvatarEditor((v) => !v)}
                title="Change profile icon"
                aria-label="Change profile icon"
                className="group relative rounded-full shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--browser-accent)]"
              >
                <ProfileAvatar profile={active} size="lg" />
                <span className="absolute -bottom-0.5 -right-0.5 w-5 h-5 rounded-full bg-white dark:bg-[#1F2430] border border-slate-200 dark:border-[#343B4D] flex items-center justify-center text-slate-600 dark:text-slate-200 shadow-sm group-hover:text-[var(--browser-accent)]">
                  <Camera className="w-3 h-3" />
                </span>
              </button>
              <div className="min-w-0">
                <p className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {active?.name}
                </p>
                <p className="text-[12.5px] text-slate-500 dark:text-slate-400 truncate">
                  {active?.email || 'Local browser profile'}
                </p>
                <button
                  type="button"
                  onClick={() => setShowAvatarEditor((v) => !v)}
                  className="mt-0.5 text-[11.5px] font-medium accent-text hover:underline"
                >
                  {showAvatarEditor ? 'Done editing icon' : 'Change icon'}
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="Close accounts menu"
              className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:bg-slate-200/70 dark:hover:bg-[#242936]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Inline profile icon customizer */}
          {showAvatarEditor && active && (
            <div className="mt-3.5 p-3 rounded-xl bg-white dark:bg-[#1A1F2B] border border-slate-200 dark:border-[#2C3344] space-y-2.5">
              <div className="flex items-center gap-2">
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handleFileChange}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="flex-1 h-8 px-3 rounded-lg accent-bg text-white text-[12px] font-medium inline-flex items-center justify-center gap-1.5"
                >
                  <Camera className="w-3.5 h-3.5" />
                  Upload photo
                </button>
                {active.avatarUrl && (
                  <button
                    type="button"
                    onClick={() => {
                      setAvatarError('');
                      onUpdateProfile(active.id, {avatarUrl: undefined});
                    }}
                    title="Reset to letter icon"
                    className="h-8 px-2.5 rounded-lg border border-slate-200 dark:border-[#2F3648] text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#232938] inline-flex items-center gap-1"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                    Reset
                  </button>
                )}
              </div>

              <div>
                <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400 mb-1.5">
                  Badge color
                </p>
                <div className="flex items-center gap-2">
                  {AVATAR_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        setAvatarError('');
                        onUpdateProfile(active.id, {color: c, avatarUrl: undefined});
                      }}
                      style={{backgroundColor: c}}
                      aria-label="Pick avatar color"
                      className={`w-6 h-6 rounded-full transition-transform ${
                        !active.avatarUrl && active.color === c
                          ? 'ring-2 ring-offset-2 ring-slate-500 dark:ring-offset-[#1A1F2B] scale-105'
                          : 'hover:scale-105'
                      }`}
                    />
                  ))}
                </div>
              </div>

              {avatarError && (
                <p className="text-[11.5px] text-rose-600 dark:text-rose-400">{avatarError}</p>
              )}
            </div>
          )}

          <div className="mt-4 grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => {
                onOpenMail();
                onClose();
              }}
              className="h-9 px-3 rounded-lg bg-white dark:bg-[#1E2330] border border-slate-200 dark:border-[#2E3444] text-[12.5px] font-medium text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-[#262C3C]"
            >
              <SiteIcon idOrUrl="gmail" size="xs" />
              Gmail
            </button>
            <a
              href="https://outlook.live.com/mail/"
              target="_blank"
              rel="noopener noreferrer"
              className="h-9 px-3 rounded-lg bg-white dark:bg-[#1E2330] border border-slate-200 dark:border-[#2E3444] text-[12.5px] font-medium text-slate-800 dark:text-slate-100 flex items-center justify-center gap-2 hover:bg-slate-50 dark:hover:bg-[#262C3C]"
            >
              <SiteIcon idOrUrl="hotmail" size="xs" />
              Hotmail
              <ExternalLink className="w-3 h-3 text-slate-400" />
            </a>
          </div>
        </div>

        {/* Account switcher */}
        <div className="p-3">
          <p className="px-2 pb-1.5 text-[11.5px] font-medium text-slate-500 dark:text-slate-400">
            Accounts &amp; profiles
          </p>
          <div className="space-y-0.5 max-h-48 overflow-y-auto browser-scroll">
            {profiles.map((p) => {
              const isCurrent = p.id === active?.id;
              return (
                <div
                  key={p.id}
                  className={`flex items-center justify-between gap-2 px-2 py-2 rounded-lg transition-colors ${
                    isCurrent
                      ? 'bg-slate-100 dark:bg-[#232836]'
                      : 'hover:bg-slate-50 dark:hover:bg-[#1F2430]'
                  }`}
                >
                  <button
                    type="button"
                    onClick={() => {
                      onSelectProfile(p.id);
                      setShowAvatarEditor(false);
                    }}
                    className="flex items-center gap-2.5 min-w-0 flex-1 text-left"
                  >
                    <ProfileAvatar profile={p} size="sm" />
                    <div className="min-w-0">
                      <p className="text-[13px] font-medium text-slate-900 dark:text-slate-100 truncate">
                        {p.name}
                      </p>
                      <p className="text-[11.5px] text-slate-500 dark:text-slate-400 truncate">
                        {p.email || 'No email added'}
                      </p>
                    </div>
                  </button>
                  {isCurrent ? (
                    <Check className="w-4 h-4 accent-text shrink-0" />
                  ) : profiles.length > 1 ? (
                    <button
                      type="button"
                      onClick={() => onRemoveProfile(p.id)}
                      aria-label={`Remove ${p.name}`}
                      className="w-6 h-6 rounded flex items-center justify-center text-slate-400 hover:text-rose-600"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  ) : null}
                </div>
              );
            })}
          </div>

          {/* Add new profile form */}
          {showCreate ? (
            <form onSubmit={handleCreate} className="mt-3 p-3 rounded-xl bg-slate-50 dark:bg-[#14171F] border border-slate-200 dark:border-[#262B38] space-y-2.5">
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Account name"
                required
                className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#101319] border border-slate-200 dark:border-[#2D3342] text-[12.5px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="Email (Gmail or Hotmail)"
                className="w-full h-8 px-2.5 rounded-lg bg-white dark:bg-[#101319] border border-slate-200 dark:border-[#2D3342] text-[12.5px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
              <div className="flex items-center gap-1.5">
                {AVATAR_COLORS.map((c) => (
                  <button
                    key={c}
                    type="button"
                    onClick={() => setColor(c)}
                    style={{backgroundColor: c}}
                    aria-label="Pick avatar color"
                    className={`w-5 h-5 rounded-full ${
                      color === c ? 'ring-2 ring-offset-2 ring-slate-400 dark:ring-offset-[#14171F]' : ''
                    }`}
                  />
                ))}
              </div>
              <div className="flex justify-end gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setShowCreate(false)}
                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-slate-600 dark:text-slate-300"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-3 py-1.5 rounded-lg text-[12px] font-medium text-white accent-bg"
                >
                  Save account
                </button>
              </div>
            </form>
          ) : (
            <button
              type="button"
              onClick={() => setShowCreate(true)}
              className="mt-2 w-full h-9 px-3 rounded-lg border border-dashed border-slate-300 dark:border-[#2E3444] text-[12.5px] font-medium text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-[#1F2430] flex items-center justify-center gap-1.5"
            >
              <Plus className="w-3.5 h-3.5" />
              Add account (Gmail or Hotmail)
            </button>
          )}
          {isAdminProfile && (
            <button
              type="button"
              onClick={() => {
                onOpenAdmin();
                onClose();
              }}
              className="mt-2 w-full h-9 px-3 rounded-lg accent-soft accent-text text-[12.5px] font-semibold flex items-center justify-center gap-1.5 hover:opacity-90 transition-opacity"
            >
              <ShieldCheck className="w-4 h-4" />
              Open Admin Panel
            </button>
          )}
        </div>

        <div className="px-4 py-3 border-t border-slate-200/80 dark:border-[#242834] flex items-center justify-between text-[12px] text-slate-500 dark:text-slate-400">
          <span className="inline-flex items-center gap-1.5">
            <UserCheck className="w-3.5 h-3.5" />
            Saved on this device
          </span>
          <a
            href="https://myaccount.google.com"
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium accent-text hover:underline"
          >
            Manage Google
          </a>
        </div>
      </div>
    </div>
  );
}
