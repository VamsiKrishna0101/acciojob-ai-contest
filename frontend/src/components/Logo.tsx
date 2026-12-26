/** A bowl that is also a speech bubble. */
export function LogoMark({ size = 32 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0 text-white">
      <rect width="32" height="32" rx="8" className="fill-brand" />
      <path d="M6 15.5h20a10 10 0 0 1-14.6 8.8L6.8 26l1.5-4.2A10 10 0 0 1 6 15.5z" fill="currentColor" />
      <path
        d="M16 12.2c-2.2-1.7 2.2-3.3 0-5.7"
        stroke="currentColor"
        strokeWidth="2.4"
        strokeLinecap="round"
        fill="none"
      />
    </svg>
  );
}

/** The name takes the text colour of the place it is in. */
export function Logo() {
  return (
    <span className="flex items-center gap-2.5">
      <LogoMark />
      <span className="display text-[1.625rem]">Genie</span>
      <span className="sr-only">by Twiggy</span>
    </span>
  );
}
