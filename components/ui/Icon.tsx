import type { ReactNode } from "react";

/** Thin rounded strokes, like the snowflake. Always next to a word. */
const PATHS = {
  play: <path d="M8 5.5v13l10.5-6.5z" />,
  pause: <path d="M8.5 5.5v13M15.5 5.5v13" />,
  replay: <path d="M4.5 12a7.5 7.5 0 1 0 2.4-5.5M4.5 4.5v4h4" />,
  mic: <path d="M12 3.5a3 3 0 0 1 3 3v5a3 3 0 0 1-6 0v-5a3 3 0 0 1 3-3zM6 11.5a6 6 0 0 0 12 0M12 17.5v3" />,
  keyboard: <path d="M3.5 7.5h17v9h-17zM7 11h.1M10.5 11h.1M14 11h.1M17 11h.1M8 14h8" />,
  scan: <path d="M4 8V5.5A1.5 1.5 0 0 1 5.5 4H8M16 4h2.5A1.5 1.5 0 0 1 20 5.5V8M20 16v2.5a1.5 1.5 0 0 1-1.5 1.5H16M8 20H5.5A1.5 1.5 0 0 1 4 18.5V16M8.5 8.5h3v3h-3zM14 8.5h1.5M14 12.5h1.5v3M8.5 15.5h3" />,
  phone: <path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 6 6l1.5-2 4 1.5v3a2 2 0 0 1-2 2A15.5 15.5 0 0 1 4.5 5.500a2 2 0 0 1 2-2z" />,
  arrow: <path d="M5 12h14M13 6l6 6-6 6" />,
  back: <path d="M19 12H5M11 6l-6 6 6 6" />,
  check: <path d="M5 12.5l4.5 4.5L19 7.5" />,
  close: <path d="M6 6l12 12M18 6L6 18" />,
  sound: <path d="M4 9.5h3l4.5-4v13l-4.5-4H4zM15 9a4 4 0 0 1 0 6M17.5 6.5a7.5 7.5 0 0 1 0 11" />,
  mute: <path d="M4 9.5h3l4.5-4v13l-4.5-4H4zM15.5 9.500l5 5M20.5 9.500l-5 5" />,
  calendar: <path d="M4.5 6.5h15v13h-15zM4.5 10.5h15M8.5 4v4M15.5 4v4" />,
  wrench: <path d="M14.5 6.500a4 4 0 0 0-5.3 5.300l-5.2 5.2 2 2 5.2-5.200a4 4 0 0 0 5.3-5.300l-2.5 2.5-2-2z" />,
  shield: <path d="M12 3.500l7 2.500v5.500c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6zM9 12l2.2 2.200L15.2 10" />,
  pin: <path d="M12 21s6.5-5.700 6.5-11a6.5 6.5 0 0 0-13 0c0 5.3 6.5 11 6.5 11zM12 12.500a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z" />,
  clock: <path d="M12 20.500a8.5 8.5 0 1 0 0-17 8.5 8.5 0 0 0 0 17zM12 7.500V12l3 2" />,
  box: <path d="M4 8l8-4.500L20 8v8l-8 4.500L4 16zM4 8l8 4.500L20 8M12 12.500v8" />,
  doc: <path d="M7 3.500h7l4 4v13H7zM14 3.500v4h4M9.5 12h6M9.5 15.500h6" />,
  van: <path d="M2.5 7h11v9h-11zM13.5 10h4l3 3v3h-7M7 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4zM17 18.500a2 2 0 1 0 0-4 2 2 0 0 0 0 4z" />,
  print: <path d="M7 8.500v-5h10v5M7 16.500H4.500v-8h15v8H17M7 13.500h10v7H7z" />,
  rotate: <path d="M3.5 12c0-2.2 3.800-4 8.5-4s8.5 1.800 8.5 4-3.800 4-8.5 4M9.5 13.500L12 16l-2.5 2.5" />,
  spark: <path d="M12 3.500c.6 4.400 2.100 5.900 6.5 6.5-4.400.6-5.900 2.100-6.5 6.5-.6-4.400-2.100-5.900-6.5-6.5 4.400-.6 5.900-2.100 6.5-6.500zM18.5 16.500v4M16.5 18.500h4" />,
} satisfies Record<string, ReactNode>;

export type IconName = keyof typeof PATHS;

export function Icon({ name, size = 24, className = "" }: { name: IconName; size?: number; className?: string }) {
  return (
    <svg aria-hidden viewBox="0 0 24 24" width={size} height={size} className={`shrink-0 fill-none stroke-current ${className}`} strokeWidth={1.6} strokeLinecap="round" strokeLinejoin="round">
      {PATHS[name]}
    </svg>
  );
}
