import { OpenTheApp } from "@/components/Entrance";
import { euros } from "@/lib/format";
import type { FilmFacts } from "@/lib/replay/story";

/** Always on screen while the film plays, and under the still version. */
export const HONESTY = "A real day, replayed from Brévane’s data. The coldflow.ai invoice is calculated by our engine from the same report. Positions and roads are approximate.";

const whole = (amount: number) => euros(Math.round(amount));

/** The yearly figure, then the one way into the app. */
export function End({ facts, onReplay, still = false }: { facts: FilmFacts; onReplay?: () => void; still?: boolean }) {
  const { day } = facts;
  return (
    <section aria-label="What it adds up to" className={`z-20 flex flex-col items-center gap-5 px-5 text-center ${still ? "py-16" : "absolute inset-x-0 bottom-0 bg-gradient-to-t from-page via-page/95 to-transparent pt-24 pb-4 motion-safe:animate-rise"}`}>
      {/* Yearly figure and average weekday: docs/key-figures.md, from scripts/audit_levers.py (section H) and scripts/build_replay.py. */}
      <p className="figure text-7xl text-lost sm:text-9xl">€185k a year.</p>
      <p className="max-w-xl text-xl text-pretty sm:text-2xl">of finished work never billed. An average weekday is about €770.</p>
      <div className="flex flex-col items-center gap-2 sm:flex-row sm:gap-4">
        <OpenTheApp className="min-h-16 px-10 text-xl" />
        {onReplay && (
          <button type="button" onClick={onReplay} className="press min-h-11 rounded-full px-5 font-medium underline-offset-4 hover:underline">
            Play again
          </button>
        )}
      </div>
      <details className="max-w-2xl text-left text-sm text-muted">
        <summary className="inline-flex min-h-11 cursor-pointer items-center underline-offset-4 hover:text-ink hover:underline">How this is calculated</summary>
        <p className="mt-1">
          {day.visits} visits of 27 July 2026, from Brévane’s own exports. They were billed {whole(day.invoiced)}, excluding VAT. From the same reports, the rate card and the contracts, our engine bills {whole(day.engine)}:
          the {whole(day.lost)} never billed, plus a {whole(day.unsure)} fan we are less sure about, minus {whole(day.overcharged)} that two customers should not have paid. 27 July is a stronger day than most: an average weekday is about €770.
        </p>
        <p className="mt-2">Vans are drawn from their branch to each visit along likely roads: these are not GPS tracks. Most addresses are placed by postcode. Lyon’s paper slips carry no time, so those visits are spread over the day, in order.</p>
      </details>
      <p className="max-w-3xl text-sm text-muted">{HONESTY}</p>
    </section>
  );
}
