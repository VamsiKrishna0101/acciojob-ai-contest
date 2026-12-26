import type { VegType } from "@/lib/types";

const LABELS: Record<VegType, string> = { veg: "Veg", egg: "Contains egg", nonveg: "Non-veg" };
const COLOURS: Record<VegType, string> = { veg: "#0b7a4b", egg: "#b26a00", nonveg: "#a3271a" };

/** The mark printed on every food packet in India: a circle for veg, a triangle for non-veg. */
export function VegMark({ type, size = 14 }: { type: VegType; size?: number }) {
  const colour = COLOURS[type];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 16 16"
      role="img"
      aria-label={LABELS[type]}
      className="inline-block shrink-0 align-[-0.1em]"
    >
      <title>{LABELS[type]}</title>
      <rect x="1" y="1" width="14" height="14" rx="3" fill="white" stroke={colour} strokeWidth="1.6" />
      {type === "nonveg" ? <path d="M8 4 12 11.5H4z" fill={colour} /> : <circle cx="8" cy="8" r="3.4" fill={colour} />}
    </svg>
  );
}
