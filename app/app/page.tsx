import type { Metadata } from "next";
import Link from "next/link";
import { Doors } from "@/components/Doors";
import { ArrivalTitle } from "@/components/Entrance";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/ui/Icon";
import { Snowflake } from "@/components/ui/Snowflake";
import { SoundToggle } from "@/components/ui/Sounds";
import { TODAY } from "@/lib/clock";
import { getCustomer, stopsOn } from "@/lib/data";

export const metadata: Metadata = { title: "The app · coldflow.ai" };

/** Brévane's export never changes: the hints are read once, when the app is built. */
export const dynamic = "force-static";

const DEMO_TECHNICIAN = "E097";

/** The app's entrance: four people, four ways in. No login, no menu. */
export default function AppEntrance() {
  const first = stopsOn(TODAY, DEMO_TECHNICIAN).toSorted((a, b) => a.slot.localeCompare(b.slot))[0];
  const customer = first ? getCustomer(first.customerId)?.name : null;
  const hints = {
    technician: first && customer ? `${first.slot.slice(0, 5)} · ${customer}` : "Today's route, stop by stop",
    office: `${stopsOn(TODAY).length} visits planned today, in Paris and Lyon`,
  };

  return (
    <div className="relative isolate flex min-h-dvh flex-col overflow-x-clip">
      <header className="flex min-h-20 items-center justify-between gap-4 px-5 py-4 sm:px-8">
        <Logo height={26} />
        <div className="flex items-center gap-2">
          <Link href="/" className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-muted hover:bg-surface hover:text-ink">
            <Icon name="play" size={18} />
            <span className="max-sm:hidden">Watch the demo</span>
            <span className="sm:hidden">Demo</span>
          </Link>
          <SoundToggle />
        </div>
      </header>

      <main className="mx-auto flex w-full max-w-7xl flex-1 flex-col items-center justify-center gap-8 px-5 pt-2 pb-12 sm:gap-10 sm:px-8">
        <div className="flex flex-col items-center gap-6 text-center">
          <div className="relative grid size-40 place-items-center sm:size-48">
            <span aria-hidden className="dots absolute -inset-16" />
            <Snowflake size={104} lit gather />
          </div>
          <ArrivalTitle className="animate-rise text-4xl font-medium tracking-tight text-balance sm:text-6xl">Who are you today?</ArrivalTitle>
          <p className="max-w-xl animate-rise text-lg text-pretty text-muted sm:text-xl">Four people at Brévane open coldflow.ai every day. Take the seat of one of them: no login.</p>
        </div>

        <Doors hints={hints} />

        <Link href="/labels" data-sound="open" className="press glass-thin group flex min-h-16 w-full max-w-xl items-center gap-4 rounded-full py-3 pr-6 pl-4 hover:bg-page">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-surface">
            <Icon name="scan" />
          </span>
          <span className="flex-1 text-pretty">
            <span className="font-medium">Scan a machine label</span>
            <span className="text-muted"> with your phone, like a customer would</span>
          </span>
          <Icon name="arrow" size={20} className="transition-transform duration-200 group-hover:translate-x-1" />
        </Link>
      </main>
    </div>
  );
}
