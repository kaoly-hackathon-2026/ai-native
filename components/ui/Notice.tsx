import type { ReactNode } from "react";

/** Something went wrong, or needs attention. Always says what to do next. */
export function Notice({ children }: { children: ReactNode }) {
  return (
    <p role="alert" className="rounded-card border border-alert/30 bg-page px-5 py-4 text-alert">
      {children}
    </p>
  );
}
