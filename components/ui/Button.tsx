import Link from "next/link";
import type { ComponentProps } from "react";

const BASE =
  "inline-flex min-h-14 items-center justify-center gap-3 rounded-card px-6 text-lg font-medium transition-colors duration-150 disabled:pointer-events-none disabled:opacity-40";

const STYLES = {
  /** The one main action of a screen. */
  primary: `${BASE} bg-ink text-on-ink hover:bg-ink/85`,
  secondary: `${BASE} border border-line bg-page text-ink hover:border-muted`,
  quiet: "inline-flex min-h-11 items-center gap-2 rounded-card px-3 text-muted underline-offset-4 transition-colors duration-150 hover:text-ink hover:underline",
} as const;

type Look = { look?: keyof typeof STYLES };

export function Button({ look = "primary", className = "", type = "button", ...props }: ComponentProps<"button"> & Look) {
  return <button type={type} className={`${STYLES[look]} ${className}`} {...props} />;
}

export function ButtonLink({ look = "primary", className = "", ...props }: ComponentProps<typeof Link> & Look) {
  return <Link className={`${STYLES[look]} ${className}`} {...props} />;
}
