import Link from "next/link";
import { Doors } from "@/components/Doors";
import { ArrivalTitle } from "@/components/Entrance";
import { Logo } from "@/components/Logo";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { SoundToggle } from "@/components/ui/Sounds";
import { TODAY } from "@/lib/clock";
import { getCustomer, stopsOn } from "@/lib/data";
import { euros } from "@/lib/format";
import { replayVisits } from "@/lib/replay/day";
import { filmFacts, YEAR } from "@/lib/replay/story";
import { TOUR_START } from "@/components/tour/steps";

/** Brévane's export never changes: the hints are read once, when the app is built. */
export const dynamic = "force-static";

const DEMO_TECHNICIAN = "E097";

/**
 * The home page and the app's entrance: the leak in one sentence, the guided tour as the one big action,
 * then three doors: the customer, the technician, the management. No login, no menu. The film lives at /film.
 */
export default function Home() {
  const { focus } = filmFacts(replayVisits());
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
          <Link href="/film" className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 hover:bg-page">
            <Icon name="play" size={18} />
            <span className="max-sm:hidden">Watch the film</span>
            <span className="sm:hidden">Film</span>
          </Link>
          <SoundToggle />
        </div>
      </header>

      <main className="flex flex-1 flex-col gap-6 px-5 pb-6 sm:px-8 min-[1000px]:gap-0">
        <div className="mx-auto flex max-w-xl flex-col gap-3 pt-2 min-[1000px]:max-w-none min-[1000px]:items-center min-[1000px]:text-center">
          <p className="animate-rise text-lg text-pretty">
            A Lyon technician fits a compressor. Brévane bills <span className="font-medium text-lost">{euros(focus.invoiced)}</span> instead of {euros(focus.engine)}.
            Finished work never billed: <span className="font-medium text-lost">{euros(YEAR.lost)} a year</span>.
          </p>
          <ArrivalTitle className="animate-rise text-4xl font-medium tracking-tight text-balance min-[1000px]:text-5xl">Follow one repair, from the call to the invoice</ArrivalTitle>
          <ButtonLink href={TOUR_START} className="mt-1 min-h-14 animate-rise self-start px-8 text-lg min-[1000px]:self-center">
            Take the tour
            <Icon name="arrow" size={20} />
          </ButtonLink>
          <p className="animate-rise text-pretty text-muted">Or walk in through a door. No login.</p>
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
