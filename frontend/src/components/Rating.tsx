import { Star } from "lucide-react";

export function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-medium text-ink">
      <Star size={14} aria-hidden className="fill-[#f2a413] text-[#f2a413]" />
      <span className="sr-only">Rated</span> {value.toFixed(1)}
    </span>
  );
}
