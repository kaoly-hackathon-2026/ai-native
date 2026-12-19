import Link from "next/link";
import { Logo } from "@/components/Logo";
import { IsoStill } from "@/components/scene/IsoStill";
import { Icon } from "@/components/ui/Icon";
import type { ReplayVisit } from "@/lib/replay/day";
import { BEATS, STARTS, STEP } from "@/lib/replay/film";
import type { FilmFacts } from "@/lib/replay/story";
import type { Roads } from "@/lib/replay/timeline";
import { EngineInvoice, SentInvoice } from "./cards";
import { frameAt, prepareDay } from "./day";
import { End, HONESTY } from "./End";
import { LogLine } from "./Log";
import { linesOf } from "./script";

/** No film for reduced motion, old devices or no WebGL: the same six beats and the same log, as one still page. */
export function StillFilm({ visits, roads, facts }: { visits: ReplayVisit[]; roads: Roads; facts: FilmFacts }) {
  const day = prepareDay(visits, roads, facts);
  const { focus } = facts;
  const lines = linesOf(facts);
  return (
    <main className="mx-auto flex max-w-3xl flex-col gap-10 px-4 py-6 sm:px-8">
      <header className="flex min-h-12 items-center justify-between gap-3">
        <Logo height={26} />
        <Link href="/app" className="press glass-thin inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium whitespace-nowrap hover:bg-page sm:px-5">
          Open the app
          <Icon name="arrow" size={18} />
        </Link>
      </header>
      <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-5xl">
        One breakdown, from the call to the cash.
        <span className="mt-2 block text-xl font-normal text-muted">A real job in {focus.city}, replayed from Brévane’s data.</span>
      </h1>
      <div className="aspect-[16/10] w-full overflow-hidden rounded-card bg-surface">
        <IsoStill streets={day.streets} depots={day.depots} stops={day.stops.map((s) => (s.id === focus.id ? { ...s, lifted: true } : s))} view={{ around: [day.focus.lon, day.focus.lat], closeness: 0.84 }} frame={frameAt(STARTS[3]! + STEP, day)} width={1200} height={750} places={day.places} />
      </div>
      <ol className="flex flex-col gap-8">
        {BEATS.map((beat, i) => (
          <li key={beat.id} className="flex flex-col gap-3">
            <h2 className="flex items-center gap-3 text-2xl font-medium tracking-tight">
              <span className="grid size-8 place-items-center rounded-full bg-live text-base font-semibold text-on-ink">{i + 1}</span>
              {beat.name}
            </h2>
            {lines[beat.id].map((line) => <LogLine key={line.text} line={line} current />)}
            {beat.id === "price" && (
              <div className="flex flex-wrap gap-4">
                <SentInvoice focus={focus} />
                <EngineInvoice focus={focus} shown={focus.lines.length + 1} />
              </div>
            )}
          </li>
        ))}
      </ol>
      <div className="flex justify-center py-6"><End facts={facts} /></div>
      <p className="text-sm text-muted">{HONESTY}</p>
    </main>
  );
}
