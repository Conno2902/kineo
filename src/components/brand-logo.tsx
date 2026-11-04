import { useId } from "react";
import { cn } from "@/lib/utils";
import { BRAND } from "@/lib/brand";

/** Bildmarke: abstrahierte Figur in Bewegung, die ein „K“ formt, umkreist von einer Orbit-Bahn. */
export function BrandMark({ className, animated = true }: { className?: string; animated?: boolean }) {
  const id = useId().replace(/:/g, "");
  return (
    <svg viewBox="0 0 48 48" className={cn("size-10", className)} aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-k`} x1="0.1" y1="0" x2="0.9" y2="1">
          <stop offset="0" stopColor="#ffd28a" />
          <stop offset="0.45" stopColor="var(--primary)" />
          <stop offset="1" stopColor="#ff5e7a" />
        </linearGradient>
        <linearGradient id={`${id}-o`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#5ee7ff" />
          <stop offset="1" stopColor="#8b7bff" />
        </linearGradient>
        <radialGradient id={`${id}-bg`} cx="0.3" cy="0.2" r="1">
          <stop offset="0" stopColor="#1d2533" />
          <stop offset="1" stopColor="#090c12" />
        </radialGradient>
        <filter id={`${id}-glow`} x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="1.6" result="b" />
          <feMerge><feMergeNode in="b" /><feMergeNode in="SourceGraphic" /></feMerge>
        </filter>
      </defs>
      <rect x="1.5" y="1.5" width="45" height="45" rx="14" fill={`url(#${id}-bg)`} />
      <rect x="1.5" y="1.5" width="45" height="45" rx="14" fill="none" stroke={`url(#${id}-o)`} strokeOpacity="0.55" strokeWidth="1" />
      <g className={animated ? "mv-orbit" : undefined} style={{ transformOrigin: "24px 24px" }}>
        <ellipse cx="24" cy="24" rx="17" ry="7.5" fill="none" stroke={`url(#${id}-o)`} strokeWidth="1.3" strokeDasharray="30 8 4 8" transform="rotate(-28 24 24)" />
        <circle cx="39" cy="17" r="1.6" fill="#5ee7ff" filter={`url(#${id}-glow)`} transform="rotate(-28 24 24)" />
      </g>
      <g filter={`url(#${id}-glow)`} stroke={`url(#${id}-k)`} strokeWidth="4.2" strokeLinecap="round" strokeLinejoin="round" fill="none">
        <path d="M19 12.5 L17.2 36" />
        <path d="M18.4 24.5 L31.5 15" />
        <path d="M21.5 23 L31 35.5" />
      </g>
      <circle cx="31.8" cy="10" r="3.3" fill={`url(#${id}-k)`} filter={`url(#${id}-glow)`} />
    </svg>
  );
}

export function BrandWordmark({ className }: { className?: string }) {
  return <span className={cn("mv-wordmark text-lg font-semibold uppercase tracking-[0.32em]", className)}>{BRAND}</span>;
}
