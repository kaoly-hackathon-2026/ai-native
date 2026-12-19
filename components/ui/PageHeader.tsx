import Link from "next/link";
import type { ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { SoundToggle } from "./Sounds";

/** Top of every page: the logo leads back to the app's entrance, the page's own controls sit on the right. */
export function PageHeader({ children, home = "/app" }: { children?: ReactNode; home?: string }) {
  return (
    <header className="relative z-20 flex min-h-20 flex-wrap items-center justify-between gap-x-4 gap-y-3 px-5 py-4 sm:px-8">
      <Link href={home} aria-label="coldflow.ai, back to the start" className="press rounded-full py-2 pr-2">
        <Logo height={26} />
      </Link>
      <div className="ml-auto flex items-center gap-2">
        {children}
        <SoundToggle />
      </div>
    </header>
  );
}
