import type { ReactNode } from "react";

/** Something went wrong, or needs attention. Always says what to do next. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" data-sound-on-show="error" className="flex animate-rise items-start gap-3 rounded-block border border-alert/25 bg-page px-5 py-4 text-alert shadow-card">
      <svg aria-hidden viewBox="0 0 24 24" className="mt-0.5 size-6 shrink-0 fill-none stroke-current" strokeWidth={1.6} strokeLinecap="round">
        <circle cx="12" cy="12" r="9" />
        <path d="M12 7.5v5.5M12 16.4v.1" />
      </svg>
      <span>{children}</span>
    </p>
  );
}
