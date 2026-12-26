/** A bowl that is also a speech bubble. */
export function LogoMark({ size = 34 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 32 32" aria-hidden className="shrink-0">
      <circle cx="16" cy="16" r="16" className="fill-black" />
      <g transform="translate(16 16.6) scale(.86) translate(-16 -16)">
        <path d="M6 15.5h20a10 10 0 0 1-14.6 8.8L6.8 26l1.5-4.2A10 10 0 0 1 6 15.5z" className="fill-haldi" />
        <path
          d="M16 12.2c-2.2-1.7 2.2-3.3 0-5.7"
          className="stroke-haldi"
          strokeWidth="2.8"
          strokeLinecap="round"
          fill="none"
        />
      </g>
    </svg>
  );
}

export function Logo() {
  return (
    <span className="flex items-center gap-2">
      <LogoMark />
      <span className="display translate-y-[0.06em] text-[2rem]">Genie</span>
      <span className="sr-only">by Twiggy</span>
    </span>
  );
}
