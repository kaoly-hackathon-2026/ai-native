import type { Metadata } from "next";
import Link from "next/link";
import { Doors } from "@/components/Doors";
import { ArrivalTitle } from "@/components/Entrance";
import { Logo } from "@/components/Logo";
import { Icon } from "@/components/ui/Icon";
import { SoundToggle } from "@/components/ui/Sounds";
import { TODAY } from "@/lib/clock";
import { getCustomer, stopsOn } from "@/lib/data";
import { TOUR_START } from "@/components/tour/steps";

export const metadata: Metadata = { title: "The app · coldflow.ai" };

/** Brévane's export never changes: the hints are read once, when the app is built. */
export const dynamic = "force-static";

const DEMO_TECHNICIAN = "E097";

/** The app's entrance: Brévane as a model on a table, three doors: the customer, the technician, the management. No login, no menu. */
export default function AppEntrance() {
  const first = stopsOn(TODAY, DEMO_TECHNICIAN).toSorted((a, b) => a.slot.localeCompare(b.slot))[0];
  const customer = first ? getCustomer(first.customerId)?.name : null;
  const hints = {
    technician: first && customer ? `${first.slot.slice(0, 5)} · ${customer}` : "Today's route, stop by stop",
    management: `${stopsOn(TODAY).length} visits today. What ran alone, what waits for you.`,
  };

  return (
    <div className="flex min-h-dvh flex-col overflow-x-clip bg-linear-to-b from-line/70 via-surface to-surface">
      <header className="flex min-h-20 items-center justify-between gap-4 px-5 py-4 max-[359px]:gap-1 max-[359px]:px-4 sm:px-8">
        <Logo height={26} />
        <div className="flex items-center gap-2 max-[359px]:gap-0">
          <Link href="/" className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 hover:bg-page">
            <Icon name="play" size={18} />
            <span className="max-sm:hidden">Watch the demo</span>
            <span className="sm:hidden">Demo</span>
          </Link>
          <SoundToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 px-5 pb-6 sm:px-8 min-[1000px]:gap-0">
        <div className="mx-auto flex max-w-xl flex-col gap-3 pt-2 min-[1000px]:max-w-none min-[1000px]:items-center min-[1000px]:text-center">
          <ArrivalTitle className="animate-rise text-4xl font-medium tracking-tight text-balance min-[1000px]:text-5xl">Who are you today?</ArrivalTitle>
          <p className="animate-rise text-lg text-pretty text-muted">Three doors into Brévane’s day. Take a seat: no login.</p>
          <Link href={TOUR_START} className="press -ml-3 inline-flex min-h-11 animate-rise items-center gap-2 self-start rounded-full px-3 font-medium text-live underline-offset-4 hover:underline min-[1000px]:ml-0 min-[1000px]:self-center">
            <Icon name="route" size={20} />
            Take the tour
          </Link>
        </div>

        <Doors hints={hints} />

        <div className="mx-auto flex w-full max-w-xl flex-col items-center gap-3 min-[1000px]:-mt-32 min-[1000px]:mr-[max(0px,calc((100%-1200px)/2))] min-[1000px]:ml-auto min-[1000px]:max-w-md">
          <Link href="/labels" data-sound="open" className="press glass-thin group flex min-h-16 w-full items-center gap-4 rounded-full py-3 pr-6 pl-3 hover:bg-page">
            <span className="grid size-11 shrink-0 place-items-center rounded-full bg-page">
              <Icon name="scan" />
            </span>
            <span className="flex-1 text-pretty">
              <span className="font-medium">Scan a machine label</span>
              <span className="text-muted"> with your phone, like a customer would</span>
            </span>
            <Icon name="arrow" size={20} className="transition-transform duration-200 group-hover:translate-x-1" />
          </Link>
          <Link href="/proof" className="inline-flex min-h-11 items-center text-sm text-muted underline underline-offset-4 hover:text-live">
            How we check our numbers
          </Link>
        </div>
      </main>
    </div>
  );
}
