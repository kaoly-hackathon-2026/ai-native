import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import type { FilmFacts } from "@/lib/replay/story";
import { whole } from "./script";

/** Always on screen while the film plays, and under the still version. */
export const HONESTY = "A real job, replayed from Brévane’s data. The coldflow.ai steps and invoice are calculated by our code from the same report. Positions and roads are approximate. Nothing is sent.";

/** Where the tour starts: the customer's call. components/tour reads `?tour=1`. */
export const TOUR = "/call?tour=1";

/** The yearly figure, then the two ways on: the guided tour, or alone. */
export function End({ facts, onReplay }: { facts: FilmFacts; onReplay?: () => void }) {
  const { day, year, lyon } = facts;
  return (
    <section aria-label="What it adds up to" className="flex w-full max-w-xl flex-col items-center gap-4 text-center motion-safe:animate-rise">
      <p className="text-base font-medium text-lost">Finished work never billed at Brévane</p>
      <p className="figure text-6xl text-lost sm:text-8xl small:text-5xl short:text-5xl">{whole(year.lost)}<span className="ml-2 text-3xl tracking-normal sm:text-4xl small:text-xl short:text-xl">a year</span></p>
      <p className="max-w-md text-lg text-pretty">coldflow.ai carries every repair from the call to the invoice. A person approves. Nobody hired, nobody fired.</p>
      <div className="flex flex-col items-center gap-1">
        <ButtonLink href={TOUR} className="min-h-16 px-10 text-xl">
          Take the tour
          <Icon name="arrow" size={22} />
        </ButtonLink>
        <div className="flex items-center gap-1">
          <ButtonLink href="/app" look="quiet" className="font-medium !text-ink underline">Explore alone</ButtonLink>
          {onReplay && (
            <button type="button" onClick={onReplay} className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium hover:bg-surface">
              <Icon name="replay" size={18} />
              Play again
            </button>
          )}
        </div>
      </div>
      <details className="w-full text-left text-sm text-muted">
        <summary className="mx-auto flex min-h-11 w-fit cursor-pointer items-center underline-offset-4 hover:text-ink hover:underline">How this is calculated</summary>
        <p className="mt-1">
          {day.visits} visits of 27 July 2026, from Brévane’s own exports. They were billed {whole(day.invoiced)}, excluding VAT. From the same reports, the rate card and the contracts, our engine bills {whole(day.engine)}:
          the {whole(day.lost)} never billed, plus a {whole(day.unsure)} fan we are less sure about, minus {whole(day.overcharged)} that two customers should not have paid. All of the {whole(lyon.lost)} is in Lyon, where reports are on paper.
          27 July is a stronger day than most: an average weekday is about {whole(year.weekday)}.
        </p>
        <p className="mt-2">The call, the slip and Brévane’s invoice are this job’s own records. The assistant, the parts list and the approval show how the same job runs with coldflow.ai: that part did not happen in July. Vans follow likely roads, not GPS tracks.</p>
      </details>
    </section>
  );
}
