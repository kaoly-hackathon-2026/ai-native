import type { CSSProperties } from "react";

/**
 * The light of the product: coral to yellow to green, large and blurred. One per screen.
 * `level` (0 to 1) moves its weight from what is lost to what is kept. Place it with a class: it is absolute.
 */
export function Light({ level = 0.5, still = false, className = "" }: { level?: number; still?: boolean; className?: string }) {
  return <div aria-hidden className={`light ${still ? "" : "motion-safe:animate-drift"} ${className}`} style={{ "--level": level } as CSSProperties} />;
}

/** The same light as a level, from lost to kept. A real value sets it; say the value in words next to it. */
export function Level({ value, className = "" }: { value: number; className?: string }) {
  return <div aria-hidden className={`level ${className}`} style={{ "--level": Math.min(Math.max(value, 0), 1) } as CSSProperties} />;
}
