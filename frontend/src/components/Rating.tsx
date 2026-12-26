import { Star } from "lucide-react";

export function Rating({ value }: { value: number }) {
  return (
    <span className="inline-flex items-center gap-1 font-bold text-ink">
      <Star size={14} aria-hidden className="fill-current" />
      <span className="sr-only">Rated</span> {value.toFixed(1)}
    </span>
  );
}
