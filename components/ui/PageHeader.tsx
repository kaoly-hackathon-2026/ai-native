import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";

/** Top of every page: the logo leads home, the page's own controls sit on the right. */
export function PageHeader({ children }: { children?: ReactNode }) {
  return (
    <header className="flex min-h-20 flex-wrap items-center justify-between gap-x-6 gap-y-3 px-5 py-4 sm:px-8">
      <Link href="/" aria-label="Home" className="rounded-card">
        <Logo height={26} />
      </Link>
      {children}
    </header>
  );
}
