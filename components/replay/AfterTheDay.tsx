import Image from "next/image";
import { Doors } from "@/components/Doors";
import { euros } from "@/lib/format";

export interface DayTotals {
  visits: number;
  invoiced: number;
  engine: number;
  lost: number;
  /** Billed to customers who owed nothing. */
  overcharged: number;
  /** Probably forgotten too, but the invoice is only matched by customer, date and amount. */
  unsure: number;
}

const whole = (amount: number) => euros(Math.round(amount));

/** What the day adds up to, then the way into the app. */
export function AfterTheDay({ totals }: { totals: DayTotals }) {
  return (
    <section id="app" className="relative isolate flex min-h-svh flex-col justify-center gap-12 overflow-hidden px-6 py-16 sm:px-12">
      <Image
        src="/brand/mark-white.svg" alt="" width={900} height={900} unoptimized
        className="absolute -right-72 -bottom-72 -z-10 size-[44rem] max-w-none drop-shadow-[0_0_28px_rgb(11_20_24/0.13)] sm:-right-40 sm:-bottom-52 sm:size-[58rem]"
      />
      <h2 className="max-w-4xl text-4xl font-medium tracking-tight text-balance sm:text-6xl">Every repair, all the way to the invoice.</h2>
      <dl className="flex flex-col gap-x-16 gap-y-6 sm:flex-row">
        <div className="flex max-w-72 flex-col-reverse justify-end gap-1">
          <dt className="text-muted">never billed on 27 July 2026. An average weekday is about €770.</dt>
          <dd className="text-4xl font-medium tracking-tight text-alert sm:text-5xl">{whole(totals.lost)}</dd>
        </div>
        <div className="flex max-w-72 flex-col-reverse justify-end gap-1">
          {/* Yearly figure and average: docs/key-figures.md, from scripts/audit_levers.py, section H. */}
          <dt className="text-muted">of finished work never billed, every year.</dt>
          <dd className="text-4xl font-medium tracking-tight text-alert sm:text-5xl">€185k</dd>
        </div>
      </dl>
      <div className="max-w-2xl">
        <Doors />
      </div>
      <details className="max-w-2xl text-sm text-muted">
        <summary className="inline-flex min-h-11 cursor-pointer items-center underline-offset-4 hover:text-ink hover:underline">How the day is calculated</summary>
        <p className="mt-1">
          {totals.visits} visits from Brévane’s own exports. They were billed {whole(totals.invoiced)}, excluding VAT. From the same reports, the rate card and the contracts, coldflow.ai bills {whole(totals.engine)}:
          the {whole(totals.lost)} never billed, plus a {whole(totals.unsure)} fan we are less sure about, minus {whole(totals.overcharged)} that two customers should not have paid.
        </p>
        <p className="mt-2">Vans are drawn from their branch to each visit along likely roads: these are not GPS tracks. Most addresses are placed by postcode. Lyon’s paper slips carry no time, so those visits are spread over the day, in order.</p>
      </details>
    </section>
  );
}
