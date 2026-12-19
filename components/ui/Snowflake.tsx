import type { CSSProperties } from "react";

/** The six arrows of the logo, each with the direction it arrives from. */
const ARROWS = [
  "M50 5L50 38M61.49 17.36L50 27L38.51 17.36",
  "M88.97 27.5L60.39 44M84.01 43.63L69.92 38.5L72.52 23.73",
  "M88.97 72.5L60.39 56M72.52 76.27L69.92 61.5L84.01 56.37",
  "M50 95L50 62M38.51 82.64L50 73L61.49 82.64",
  "M11.03 72.5L39.61 56M15.99 56.37L30.08 61.5L27.48 76.27",
  "M11.03 27.5L39.61 44M27.48 23.73L30.08 38.5L15.99 43.63",
];

/**
 * The snowflake, alive: the product's only loader, its entrance, and the heart of the assistant.
 * `gather` plays the opening once (the arrows slide to the centre), `turn` keeps it moving while something is really loading.
 * For the plain logo, use <Logo />.
 */
export function Snowflake({ size = 96, gather = false, turn = false, tone = "ink", lit = false, className = "" }: { size?: number; gather?: boolean; turn?: boolean; tone?: "ink" | "white"; lit?: boolean; className?: string }) {
  return (
    <span aria-hidden className={`relative inline-grid place-items-center ${className}`} style={{ width: size, height: size }}>
      {lit && <span className="light inset-[-45%] motion-safe:animate-breathe" style={{ "--level": 0.5, filter: `blur(${Math.round(size / 3.2)}px)` } as CSSProperties} />}
      <svg viewBox="0 0 100 100" width={size} height={size} className={`snowflake relative overflow-visible fill-none ${gather ? "snowflake-gather" : ""} ${turn ? "snowflake-turn" : ""}`} stroke={tone === "ink" ? "var(--color-ink)" : "#fff"} strokeWidth={6} strokeLinecap="round" strokeLinejoin="round">
        {ARROWS.map((d, i) => {
          const angle = ((60 * i - 90) * Math.PI) / 180;
          return <path key={i} d={d} style={{ "--i": i, "--x": `${Math.round(34 * Math.cos(angle))}px`, "--y": `${Math.round(34 * Math.sin(angle))}px` } as CSSProperties} />;
        })}
      </svg>
    </span>
  );
}
