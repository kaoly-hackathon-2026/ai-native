import type { ReactNode } from "react";

const SIZES = { md: "text-4xl sm:text-5xl", lg: "text-5xl sm:text-7xl", xl: "text-6xl sm:text-8xl xl:text-9xl" };

/** A very large, calm figure with its quiet label. `tone="alert"` only for money lost. */
export function Figure({ value, label, size = "lg", tone = "ink", className = "" }: { value: ReactNode; label: ReactNode; size?: keyof typeof SIZES; tone?: "ink" | "alert"; className?: string }) {
  return (
    <div className={`flex flex-col gap-2 ${className}`}>
      <span className={`figure ${SIZES[size]} ${tone === "alert" ? "text-alert" : "text-ink"}`}>{value}</span>
      <span className="max-w-xs text-base text-muted">{label}</span>
    </div>
  );
}
