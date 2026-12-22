interface BrowserLogoProps {
  className?: string;
}

export function BrowserLogo({className = 'w-5 h-5'}: BrowserLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <circle cx="16" cy="16" r="13.5" stroke="currentColor" strokeWidth="2.2" />
      <path
        d="M16 6.5L19.4 16L16 25.5L12.6 16L16 6.5Z"
        fill="currentColor"
        opacity="0.92"
      />
      <circle cx="16" cy="16" r="2.2" className="fill-white dark:fill-[#0F1115]" />
    </svg>
  );
}
