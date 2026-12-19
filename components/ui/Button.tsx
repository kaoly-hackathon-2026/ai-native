import Link from "next/link";
import type { ComponentProps } from "react";

const BASE =
  "press inline-flex min-h-14 items-center justify-center gap-3 rounded-full px-7 text-lg font-medium select-none disabled:pointer-events-none disabled:opacity-40";

const STYLES = {
  /** The one main action of a screen: a black pill. */
  primary: `${BASE} bg-ink text-on-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_14px_28px_-14px_rgb(11_20_24/0.55)] hover:bg-ink/88`,
  secondary: `${BASE} glass-thin text-ink hover:bg-page`,
  quiet: "press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-muted underline-offset-4 hover:bg-surface hover:text-ink",
} as const;

type Look = { look?: keyof typeof STYLES };

/** `data-sound` picks the click: the main button sounds rounder than the others. See components/ui/Sounds.tsx. */
export function Button({ look = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & Look) {
  return <button type={type} data-sound={look === "primary" ? "press" : undefined} className={`${STYLES[look]} ${className}`} {...props} />;
}

export function ButtonLink({ look = "primary", className = "", ...props }: ComponentProps<typeof Link> & Look) {
  return <Link data-sound={look === "primary" ? "press" : undefined} className={`${STYLES[look]} ${className}`} {...props} />;
}
