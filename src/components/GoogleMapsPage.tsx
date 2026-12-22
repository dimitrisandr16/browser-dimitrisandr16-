import {useState, type FormEvent} from 'react';
import {ExternalLink, MapPin, Search} from 'lucide-react';

interface GoogleMapsPageProps {
  initialQuery: string;
}

const QUICK_PLACES = ['Athens', 'Paris', 'Tokyo', 'New York', 'London', 'Rome'];

export function GoogleMapsPage({initialQuery}: GoogleMapsPageProps) {
  const [input, setInput] = useState(initialQuery || '');
  const [place, setPlace] = useState(initialQuery || 'Athens, Greece');

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!input.trim()) return;
    setPlace(input.trim());
  };

  const embedUrl = `https://maps.google.com/maps?q=${encodeURIComponent(place)}&t=&z=12&ie=UTF8&iwloc=&output=embed`;
  const externalUrl = `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(place)}`;

  return (
    <div className="w-full h-full flex flex-col bg-white dark:bg-[#12141A]">
      <div className="flex flex-wrap items-center justify-between gap-3 px-5 py-2.5 bg-white dark:bg-[#171A21] border-b border-slate-200 dark:border-[#252934]">
        <div className="flex items-center gap-2 shrink-0">
          <MapPin className="w-4 h-4 text-[#34A853]" />
          <span className="font-display text-[15px] font-semibold text-slate-900 dark:text-slate-100">
            Google Maps
          </span>
        </div>

        <form onSubmit={handleSubmit} className="flex items-center gap-2 flex-1 max-w-lg min-w-[180px]">
          <div className="flex-1 flex items-center gap-2 h-9 px-3.5 rounded-lg bg-slate-100 dark:bg-[#101319] border border-slate-200 dark:border-[#2A2F3B] focus-within:border-[#34A853]">
            <Search className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <input
              type="text"
              value={input}
              onChange={(e) => setInput(e.target.value)}
              placeholder="Search city, address, or landmark..."
              aria-label="Search Google Maps"
              className="flex-1 min-w-0 bg-transparent text-[13px] text-slate-900 dark:text-slate-100 focus:outline-none"
            />
          </div>
          <button
            type="submit"
            className="h-9 px-4 rounded-lg bg-[#34A853] hover:bg-[#2B8E46] text-white text-[12.5px] font-medium whitespace-nowrap shrink-0 transition-colors"
          >
            Go
          </button>
        </form>

        <div className="hidden lg:flex items-center gap-1.5">
          {QUICK_PLACES.map((city) => (
            <button
              key={city}
              type="button"
              onClick={() => {
                setInput(city);
                setPlace(city);
              }}
              className="px-2.5 py-1 rounded-md text-[12px] font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-100 dark:hover:bg-[#232732] whitespace-nowrap"
            >
              {city}
            </button>
          ))}
        </div>

        <a
          href={externalUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1.5 text-[12.5px] font-medium accent-text hover:underline whitespace-nowrap shrink-0"
        >
          Open Maps
          <ExternalLink className="w-3.5 h-3.5" />
        </a>
      </div>

      <div className="relative flex-1 w-full bg-slate-100 dark:bg-[#101319]">
        <iframe
          key={embedUrl}
          src={embedUrl}
          title={`Google Maps — ${place}`}
          loading="lazy"
          referrerPolicy="no-referrer"
          className="w-full h-full border-0"
        />
      </div>
    </div>
  );
}
