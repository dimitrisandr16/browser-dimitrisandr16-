import {
  BarChart3,
  BookOpen,
  Calendar,
  Cloud,
  Code2,
  Compass,
  Contact,
  FileSpreadsheet,
  FileText,
  Film,
  Folder,
  Globe,
  GraduationCap,
  Image as ImageIcon,
  Languages,
  Landmark,
  Lightbulb,
  ListChecks,
  Mail,
  MapPin,
  MessageSquare,
  Music,
  Newspaper,
  NotebookPen,
  Plane,
  Play,
  Presentation,
  Shield,
  ShoppingBag,
  Sparkles,
  Store,
  Tv,
  Type,
  UserCircle,
  Video,
  Zap,
} from 'lucide-react';

interface SiteIconProps {
  idOrUrl: string;
  size?: 'xs' | 'sm' | 'md' | 'lg';
  className?: string;
}

const SIZE_MAP = {
  xs: {box: 'w-4 h-4 rounded-[5px]', icon: 'w-2.5 h-2.5', svg: 'w-2.5 h-2.5'},
  sm: {box: 'w-7 h-7 rounded-lg', icon: 'w-4 h-4', svg: 'w-4 h-4'},
  md: {box: 'w-10 h-10 rounded-xl', icon: 'w-5 h-5', svg: 'w-5 h-5'},
  lg: {box: 'w-11 h-11 rounded-xl', icon: 'w-5 h-5', svg: 'w-5 h-5'},
} as const;

function GoogleGMark({className}: {className: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        fill="#EA4335"
        d="M12 5c1.7 0 3.2.6 4.4 1.7l3.3-3.3C17.6 1.5 15 .5 12 .5 7.4.5 3.4 3.1 1.5 7l3.9 3C6.3 7.1 8.9 5 12 5z"
      />
      <path
        fill="#4285F4"
        d="M23.5 12.3c0-.8-.1-1.6-.2-2.3H12v4.5h6.5c-.3 1.5-1.1 2.7-2.4 3.6l3.7 2.9c2.2-2 3.7-5 3.7-8.7z"
      />
      <path
        fill="#FBBC05"
        d="M5.4 14.3c-.2-.7-.4-1.5-.4-2.3s.2-1.6.4-2.3L1.5 6.7C.5 8.5 0 10.2 0 12s.5 3.5 1.5 5.3l3.9-3z"
      />
      <path
        fill="#34A853"
        d="M12 23.5c3.2 0 5.9-1.1 7.8-2.9l-3.7-2.9c-1.1.7-2.4 1.2-4.1 1.2-3.1 0-5.7-2.1-6.6-4.9l-3.9 3C3.4 20.9 7.4 23.5 12 23.5z"
      />
    </svg>
  );
}

function GmailMark({className}: {className: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="2" y="4.5" width="20" height="15" rx="2.5" fill="#FFFFFF" stroke="#E2E8F0" strokeWidth="1" />
      <path d="M2.5 6.5L12 13L21.5 6.5" stroke="#EA4335" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" />
      <path d="M3 7V17.5C3 18.3 3.7 19 4.5 19H6V10.5" fill="#4285F4" />
      <path d="M21 7V17.5C21 18.3 20.3 19 19.5 19H18V10.5" fill="#34A853" />
      <path d="M18 10.5L12 14.5L6 10.5V7L12 11L18 7V10.5Z" fill="#EA4335" />
    </svg>
  );
}

function OutlookMark({className}: {className: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} fill="none" aria-hidden="true">
      <rect x="9" y="5" width="13" height="14" rx="2" fill="#28A8EA" />
      <path d="M9 8.5L15.5 13L22 8.5" stroke="#FFFFFF" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" />
      <rect x="2" y="6.5" width="11" height="11" rx="2" fill="#0078D4" />
      <circle cx="7.5" cy="12" r="2.8" stroke="#FFFFFF" strokeWidth="1.7" />
    </svg>
  );
}

function YouTubeMark({className}: {className: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <rect x="1.5" y="4.5" width="21" height="15" rx="4.2" fill="#FF0000" />
      <path d="M10 9.2L15.5 12L10 14.8V9.2Z" fill="#FFFFFF" />
    </svg>
  );
}

function GoogleDriveMark({className}: {className: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path d="M8.5 3.5h7l6 10.5h-7L8.5 3.5z" fill="#FBBC05" />
      <path d="M2.5 14l3.5 6h12l3.5-6H2.5z" fill="#4285F4" />
      <path d="M8.5 3.5L2.5 14l3.5 6L12 9.5 8.5 3.5z" fill="#34A853" />
    </svg>
  );
}

function GoogleMapsMark({className}: {className: string}) {
  return (
    <svg viewBox="0 0 24 24" className={className} aria-hidden="true">
      <path
        d="M12 2.5C7.9 2.5 4.5 5.8 4.5 9.9c0 5.3 7.5 11.6 7.5 11.6s7.5-6.3 7.5-11.6c0-4.1-3.4-7.4-7.5-7.4z"
        fill="#34A853"
      />
      <path d="M12 2.5c-2.5 0-4.7 1.2-6 3.1l6 4.3V2.5z" fill="#EA4335" />
      <path d="M12 2.5v7.4l6-4.3c-1.3-1.9-3.5-3.1-6-3.1z" fill="#4285F4" />
      <circle cx="12" cy="9.9" r="3" fill="#FFFFFF" />
    </svg>
  );
}

function normalizeSiteKey(raw: string): string {
  const s = raw.toLowerCase();
  if (s === 'gmail' || s.includes('mail.google.com') || s === 'dimitris://mail') return 'gmail';
  if (
    s === 'hotmail' ||
    s === 'outlook' ||
    s.includes('hotmail.com') ||
    s.includes('outlook.live.com') ||
    s.includes('outlook.com') ||
    s.includes('live.com')
  ) {
    return 'hotmail';
  }
  if (s === 'yahoo-mail' || s.includes('mail.yahoo.com')) return 'yahoo-mail';
  if (s === 'icloud-mail' || s.includes('icloud.com')) return 'icloud-mail';
  if (s === 'proton-mail' || s.includes('proton.me') || s.includes('protonmail')) return 'proton-mail';
  if (s === 'google-search' || s === 'google' || s === 'dimitris://google' || s.includes('dimitris://search')) return 'google-search';
  if (s === 'google-apps' || s === 'dimitris://google-apps' || s === 'all google' || s === 'all google sites') return 'google-apps';
  if (s === 'youtube' || s.startsWith('dimitris://youtube') || s.includes('youtube.com') || s.includes('youtu.be')) {
    if (s.includes('music')) return 'youtube-music';
    if (s.includes('shorts')) return 'youtube-shorts';
    if (s.includes('kids')) return 'youtube-kids';
    if (s.includes('studio')) return 'youtube-studio';
    if (s.includes('tv')) return 'youtube-tv';
    return 'youtube';
  }
  if (s === 'google-maps' || s.startsWith('dimitris://maps') || s.includes('maps.google.com')) return 'google-maps';
  if (s === 'google-news' || s === 'dimitris://news' || s.includes('news.google.com')) return 'google-news';
  if (s === 'google-drive' || s.includes('drive.google.com')) return 'google-drive';
  if (s === 'google-docs' || s.includes('docs.google.com')) return 'google-docs';
  if (s === 'google-sheets' || s.includes('sheets.google.com')) return 'google-sheets';
  if (s === 'google-slides' || s.includes('slides.google.com')) return 'google-slides';
  if (s === 'google-calendar' || s.includes('calendar.google.com')) return 'google-calendar';
  if (s === 'google-meet' || s.includes('meet.google.com')) return 'google-meet';
  if (s === 'google-keep' || s.includes('keep.google.com')) return 'google-keep';
  if (s === 'google-forms' || s.includes('forms.google.com')) return 'google-forms';
  if (s === 'google-contacts' || s.includes('contacts.google.com')) return 'google-contacts';
  if (s === 'google-classroom' || s.includes('classroom.google.com')) return 'google-classroom';
  if (s === 'google-chat' || s.includes('chat.google.com')) return 'google-chat';
  if (s === 'google-translate' || s.includes('translate.google.com')) return 'google-translate';
  if (s === 'google-photos' || s.includes('photos.google.com')) return 'google-photos';
  if (s === 'google-scholar' || s.includes('scholar.google.com')) return 'google-scholar';
  if (s === 'google-flights' || s.includes('/flights')) return 'google-flights';
  if (s === 'google-finance' || s.includes('/finance')) return 'google-finance';
  if (s === 'google-earth' || s.includes('earth.google.com')) return 'google-earth';
  if (s === 'google-play' || s.includes('play.google.com')) return 'google-play';
  if (s === 'google-cloud' || s.includes('cloud.google.com')) return 'google-cloud';
  if (s === 'chrome-web-store' || s.includes('chromewebstore')) return 'chrome-web-store';
  if (s === 'google-fonts' || s.includes('fonts.google.com')) return 'google-fonts';
  if (s === 'google-account' || s.includes('myaccount.google.com')) return 'google-account';
  if (s === 'google-notebooklm' || s.includes('notebooklm.google.com')) return 'google-notebooklm';
  if (s.includes('wikipedia.org')) return 'wikipedia';
  if (s.includes('mozilla.org')) return 'mdn';
  if (s.includes('ycombinator.com')) return 'hackernews';
  if (s.includes('openstreetmap.org')) return 'openstreetmap';
  if (s.includes('archive.org')) return 'archive';
  if (s.includes('w3.org')) return 'w3c';
  if (s.includes('github.com')) return 'github';
  return s;
}

export function SiteIcon({idOrUrl, size = 'md', className = ''}: SiteIconProps) {
  const s = SIZE_MAP[size];
  const key = normalizeSiteKey(idOrUrl);

  const boxBase = `${s.box} inline-flex items-center justify-center shrink-0 ${className}`;

  switch (key) {
    case 'google-search':
      return (
        <span className={`${boxBase} bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-[#2E3444]`}>
          <GoogleGMark className={s.svg} />
        </span>
      );
    case 'google-apps':
      return (
        <span className={`${boxBase} bg-[#1A73E8] text-white`}>
          <Sparkles className={s.icon} />
        </span>
      );
    case 'gmail':
      return (
        <span className={`${boxBase} bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-[#2E3444]`}>
          <GmailMark className={s.svg} />
        </span>
      );
    case 'hotmail':
      return (
        <span className={`${boxBase} bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-[#2E3444]`}>
          <OutlookMark className={s.svg} />
        </span>
      );
    case 'yahoo-mail':
      return (
        <span className={`${boxBase} bg-[#6001D2] text-white`}>
          <Mail className={s.icon} />
        </span>
      );
    case 'icloud-mail':
      return (
        <span className={`${boxBase} bg-[#0A84FF] text-white`}>
          <Cloud className={s.icon} />
        </span>
      );
    case 'proton-mail':
      return (
        <span className={`${boxBase} bg-[#6D4AFF] text-white`}>
          <Shield className={s.icon} />
        </span>
      );
    case 'youtube':
      return (
        <span className={`${boxBase} bg-white dark:bg-[#1E1E24] border border-slate-200/80 dark:border-[#32323C]`}>
          <YouTubeMark className={s.svg} />
        </span>
      );
    case 'youtube-music':
      return (
        <span className={`${boxBase} bg-[#FF0000] text-white`}>
          <Music className={s.icon} />
        </span>
      );
    case 'youtube-shorts':
      return (
        <span className={`${boxBase} bg-[#E11D48] text-white`}>
          <Zap className={s.icon} />
        </span>
      );
    case 'youtube-kids':
      return (
        <span className={`${boxBase} bg-[#EF4444] text-white`}>
          <Film className={s.icon} />
        </span>
      );
    case 'youtube-studio':
      return (
        <span className={`${boxBase} bg-[#B91C1C] text-white`}>
          <Play className={`${s.icon} fill-current`} />
        </span>
      );
    case 'youtube-tv':
      return (
        <span className={`${boxBase} bg-[#991B1B] text-white`}>
          <Tv className={s.icon} />
        </span>
      );
    case 'google-maps':
      return (
        <span className={`${boxBase} bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-[#2E3444]`}>
          <GoogleMapsMark className={s.svg} />
        </span>
      );
    case 'google-drive':
      return (
        <span className={`${boxBase} bg-white dark:bg-[#1E2330] border border-slate-200/80 dark:border-[#2E3444]`}>
          <GoogleDriveMark className={s.svg} />
        </span>
      );
    case 'google-news':
      return (
        <span className={`${boxBase} bg-[#1A73E8] text-white`}>
          <Newspaper className={s.icon} />
        </span>
      );
    case 'google-docs':
      return (
        <span className={`${boxBase} bg-[#4285F4] text-white`}>
          <FileText className={s.icon} />
        </span>
      );
    case 'google-sheets':
      return (
        <span className={`${boxBase} bg-[#0F9D58] text-white`}>
          <FileSpreadsheet className={s.icon} />
        </span>
      );
    case 'google-slides':
      return (
        <span className={`${boxBase} bg-[#F4B400] text-slate-900`}>
          <Presentation className={s.icon} />
        </span>
      );
    case 'google-calendar':
      return (
        <span className={`${boxBase} bg-[#1A73E8] text-white`}>
          <Calendar className={s.icon} />
        </span>
      );
    case 'google-meet':
      return (
        <span className={`${boxBase} bg-[#00897B] text-white`}>
          <Video className={s.icon} />
        </span>
      );
    case 'google-keep':
      return (
        <span className={`${boxBase} bg-[#F59E0B] text-slate-900`}>
          <Lightbulb className={s.icon} />
        </span>
      );
    case 'google-forms':
      return (
        <span className={`${boxBase} bg-[#673AB7] text-white`}>
          <ListChecks className={s.icon} />
        </span>
      );
    case 'google-contacts':
      return (
        <span className={`${boxBase} bg-[#1A73E8] text-white`}>
          <Contact className={s.icon} />
        </span>
      );
    case 'google-classroom':
      return (
        <span className={`${boxBase} bg-[#0F9D58] text-white`}>
          <GraduationCap className={s.icon} />
        </span>
      );
    case 'google-chat':
      return (
        <span className={`${boxBase} bg-[#00AC47] text-white`}>
          <MessageSquare className={s.icon} />
        </span>
      );
    case 'google-translate':
      return (
        <span className={`${boxBase} bg-[#4285F4] text-white`}>
          <Languages className={s.icon} />
        </span>
      );
    case 'google-photos':
      return (
        <span className={`${boxBase} bg-[#EA4335] text-white`}>
          <ImageIcon className={s.icon} />
        </span>
      );
    case 'google-scholar':
      return (
        <span className={`${boxBase} bg-[#1D4ED8] text-white`}>
          <BookOpen className={s.icon} />
        </span>
      );
    case 'google-flights':
      return (
        <span className={`${boxBase} bg-[#0284C7] text-white`}>
          <Plane className={s.icon} />
        </span>
      );
    case 'google-finance':
      return (
        <span className={`${boxBase} bg-[#0F9D58] text-white`}>
          <BarChart3 className={s.icon} />
        </span>
      );
    case 'google-earth':
      return (
        <span className={`${boxBase} bg-[#1E40AF] text-white`}>
          <Compass className={s.icon} />
        </span>
      );
    case 'google-play':
      return (
        <span className={`${boxBase} bg-[#01875F] text-white`}>
          <ShoppingBag className={s.icon} />
        </span>
      );
    case 'google-cloud':
      return (
        <span className={`${boxBase} bg-[#4285F4] text-white`}>
          <Cloud className={s.icon} />
        </span>
      );
    case 'chrome-web-store':
      return (
        <span className={`${boxBase} bg-[#1A73E8] text-white`}>
          <Store className={s.icon} />
        </span>
      );
    case 'google-fonts':
      return (
        <span className={`${boxBase} bg-[#EA4335] text-white`}>
          <Type className={s.icon} />
        </span>
      );
    case 'google-account':
      return (
        <span className={`${boxBase} bg-[#475569] text-white`}>
          <UserCircle className={s.icon} />
        </span>
      );
    case 'google-notebooklm':
      return (
        <span className={`${boxBase} bg-[#0F172A] text-white`}>
          <NotebookPen className={s.icon} />
        </span>
      );
    case 'wikipedia':
      return (
        <span className={`${boxBase} bg-slate-800 text-white dark:bg-slate-200 dark:text-slate-900`}>
          <BookOpen className={s.icon} />
        </span>
      );
    case 'mdn':
      return (
        <span className={`${boxBase} bg-indigo-700 text-white`}>
          <Code2 className={s.icon} />
        </span>
      );
    case 'hackernews':
      return (
        <span className={`${boxBase} bg-orange-600 text-white`}>
          <Newspaper className={s.icon} />
        </span>
      );
    case 'openstreetmap':
      return (
        <span className={`${boxBase} bg-emerald-700 text-white`}>
          <MapPin className={s.icon} />
        </span>
      );
    case 'archive':
      return (
        <span className={`${boxBase} bg-stone-700 text-white`}>
          <Landmark className={s.icon} />
        </span>
      );
    case 'w3c':
      return (
        <span className={`${boxBase} bg-blue-800 text-white`}>
          <Folder className={s.icon} />
        </span>
      );
    default:
      return (
        <span className={`${boxBase} bg-slate-700 text-white`}>
          <Globe className={s.icon} />
        </span>
      );
  }
}
