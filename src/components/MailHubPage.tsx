import {useState, type FormEvent} from 'react';
import {ExternalLink, Mail, Plus, Trash2} from 'lucide-react';
import type {BrowserProfile} from '../types/browser';
import {SiteIcon} from './SiteIcon';
import {ProfileAvatar} from './ProfileAvatar';

interface MailHubPageProps {
  profiles: BrowserProfile[];
  activeProfileId: string;
  onSelectProfile: (id: string) => void;
  onAddProfile: (name: string, email: string, color: string) => void;
  onRemoveProfile: (id: string) => void;
}

const MAIL_PROVIDERS = [
  {
    id: 'gmail',
    name: 'Gmail',
    subtitle: 'Google email',
    url: 'https://mail.google.com',
    accountUrl: 'https://accounts.google.com',
    description: 'Open your Gmail inbox, compose emails, and manage labels.',
    matchDomain: 'gmail.com',
  },
  {
    id: 'hotmail',
    name: 'Hotmail / Outlook',
    subtitle: 'Microsoft email',
    url: 'https://outlook.live.com/mail/',
    accountUrl: 'https://account.microsoft.com',
    description: 'Open your Hotmail, Outlook, Live, or MSN inbox.',
    matchDomain: 'hotmail.com',
  },
  {
    id: 'yahoo-mail',
    name: 'Yahoo Mail',
    subtitle: 'Yahoo email',
    url: 'https://mail.yahoo.com',
    accountUrl: 'https://login.yahoo.com',
    description: 'Check Yahoo messages, folders, and attachments.',
    matchDomain: 'yahoo.com',
  },
  {
    id: 'icloud-mail',
    name: 'iCloud Mail',
    subtitle: 'Apple email',
    url: 'https://www.icloud.com/mail',
    accountUrl: 'https://appleid.apple.com',
    description: 'Access your @icloud.com and @me.com inbox.',
    matchDomain: 'icloud.com',
  },
  {
    id: 'proton-mail',
    name: 'Proton Mail',
    subtitle: 'Encrypted email',
    url: 'https://mail.proton.me',
    accountUrl: 'https://account.proton.me',
    description: 'Open end-to-end encrypted email in Proton Mail.',
    matchDomain: 'proton.me',
  },
];

function getInboxUrlForEmail(email: string): string {
  const lower = email.toLowerCase();
  if (lower.includes('@hotmail.') || lower.includes('@outlook.') || lower.includes('@live.') || lower.includes('@msn.')) {
    return 'https://outlook.live.com/mail/';
  }
  if (lower.includes('@yahoo.')) return 'https://mail.yahoo.com';
  if (lower.includes('@icloud.') || lower.includes('@me.com')) return 'https://www.icloud.com/mail';
  if (lower.includes('@proton.') || lower.includes('@protonmail.')) return 'https://mail.proton.me';
  return 'https://mail.google.com';
}

function getProviderIdForEmail(email: string): string {
  const lower = email.toLowerCase();
  if (lower.includes('@hotmail.') || lower.includes('@outlook.') || lower.includes('@live.') || lower.includes('@msn.')) {
    return 'hotmail';
  }
  if (lower.includes('@yahoo.')) return 'yahoo-mail';
  if (lower.includes('@icloud.') || lower.includes('@me.com')) return 'icloud-mail';
  if (lower.includes('@proton.') || lower.includes('@protonmail.')) return 'proton-mail';
  return 'gmail';
}

export function MailHubPage({
  profiles,
  activeProfileId,
  onSelectProfile,
  onAddProfile,
  onRemoveProfile,
}: MailHubPageProps) {
  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [showAdd, setShowAdd] = useState(false);

  const handleAdd = (e: FormEvent) => {
    e.preventDefault();
    if (!email.trim()) return;
    const isMicrosoft = /@(hotmail|outlook|live|msn)\./i.test(email);
    onAddProfile(
      name.trim() || email.split('@')[0],
      email.trim(),
      isMicrosoft ? '#0078D4' : '#EA4335',
    );
    setName('');
    setEmail('');
    setShowAdd(false);
  };

  return (
    <div className="w-full h-full overflow-y-auto bg-white dark:bg-[#12141A]">
      <div className="max-w-5xl mx-auto px-6 py-9">
        <div className="flex flex-wrap items-end justify-between gap-4 pb-6 border-b border-slate-200 dark:border-[#242834]">
          <div className="flex items-center gap-3">
            <Mail className="w-6 h-6 accent-text" />
            <div>
              <h1 className="font-display text-[26px] font-semibold text-slate-900 dark:text-slate-100 tracking-tight">
                Accounts &amp; Mail
              </h1>
              <p className="text-[13.5px] text-slate-500 dark:text-slate-400">
                Launch Gmail, Hotmail / Outlook, and manage your browser email accounts.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setShowAdd((v) => !v)}
            className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium inline-flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4" />
            Add email account
          </button>
        </div>

        {showAdd && (
          <form
            onSubmit={handleAdd}
            className="mt-5 p-4 rounded-xl bg-slate-50 dark:bg-[#181C24] border border-slate-200 dark:border-[#272C38] grid sm:grid-cols-3 gap-3 items-end"
          >
            <label className="block">
              <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Account name
              </span>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="e.g. Personal or Work"
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
            </label>
            <label className="block">
              <span className="block text-[12px] font-medium text-slate-600 dark:text-slate-300 mb-1">
                Email address (Gmail or Hotmail)
              </span>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@gmail.com or name@hotmail.com"
                required
                className="w-full h-9 px-3 rounded-lg bg-white dark:bg-[#111318] border border-slate-200 dark:border-[#2E3442] text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none focus:border-[var(--browser-accent)]"
              />
            </label>
            <div className="flex gap-2">
              <button
                type="submit"
                className="h-9 px-4 rounded-lg accent-bg text-white text-[13px] font-medium"
              >
                Add
              </button>
              <button
                type="button"
                onClick={() => setShowAdd(false)}
                className="h-9 px-3 rounded-lg text-[13px] font-medium text-slate-600 dark:text-slate-300"
              >
                Cancel
              </button>
            </div>
          </form>
        )}

        {/* Saved browser email accounts */}
        <section className="mt-8">
          <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Your saved accounts
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {profiles.map((p) => {
              const active = p.id === activeProfileId;
              const inboxUrl = getInboxUrlForEmail(p.email);
              const providerId = getProviderIdForEmail(p.email);
              return (
                <div
                  key={p.id}
                  className={`p-4 rounded-xl border transition-colors ${
                    active
                      ? 'bg-[#F6F9FF] dark:bg-[#182030] border-[var(--browser-accent)]'
                      : 'bg-white dark:bg-[#171B24] border-slate-200 dark:border-[#262B38]'
                  }`}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <ProfileAvatar profile={p} size="md" />
                      <div className="min-w-0">
                        <p className="font-display text-[14.5px] font-semibold text-slate-900 dark:text-slate-100 truncate">
                          {p.name}
                        </p>
                        <p className="text-[12px] text-slate-500 dark:text-slate-400 truncate">
                          {p.email || 'Local account'}
                        </p>
                      </div>
                    </div>
                    {profiles.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onRemoveProfile(p.id)}
                        aria-label={`Remove ${p.name}`}
                        className="w-7 h-7 rounded-lg flex items-center justify-center text-slate-400 hover:text-rose-600"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    )}
                  </div>

                  <div className="mt-4 pt-3 border-t border-slate-200/70 dark:border-[#252A38] flex items-center justify-between gap-2">
                    <button
                      type="button"
                      onClick={() => onSelectProfile(p.id)}
                      className="text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white"
                    >
                      {active ? 'Active account' : 'Switch to account'}
                    </button>
                    <a
                      href={inboxUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold accent-text hover:underline"
                    >
                      <SiteIcon idOrUrl={providerId} size="xs" />
                      Open inbox
                      <ExternalLink className="w-3 h-3" />
                    </a>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* Mail services directory */}
        <section className="mt-10">
          <h2 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100 mb-3">
            Email providers
          </h2>
          <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {MAIL_PROVIDERS.map((provider) => (
              <div
                key={provider.id}
                className="flex flex-col justify-between p-4 rounded-xl bg-white dark:bg-[#171B24] border border-slate-200 dark:border-[#262B38] hover:border-slate-300 dark:hover:border-[#394052] transition-colors"
              >
                <div>
                  <div className="flex items-center gap-3">
                    <SiteIcon idOrUrl={provider.id} size="md" />
                    <div>
                      <h3 className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
                        {provider.name}
                      </h3>
                      <p className="text-[12px] text-slate-500 dark:text-slate-400">
                        {provider.subtitle}
                      </p>
                    </div>
                  </div>
                  <p className="mt-3 text-[13px] text-slate-600 dark:text-slate-300 leading-relaxed">
                    {provider.description}
                  </p>
                </div>
                <div className="mt-4 pt-3 border-t border-slate-100 dark:border-[#232836] flex items-center justify-between gap-2">
                  <a
                    href={provider.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold accent-text hover:underline"
                  >
                    Open inbox
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={provider.accountUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-[12px] text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                  >
                    Account
                  </a>
                </div>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
