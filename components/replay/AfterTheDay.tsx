import Image from "next/image";
import { OpenTheApp } from "@/components/Entrance";
import { Figure } from "@/components/ui/Figure";
import { Light } from "@/components/ui/Light";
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

/** What the day adds up to, then the one way into the app. */
export function AfterTheDay({ totals }: { totals: DayTotals }) {
  return (
    <section id="after" className="relative isolate flex min-h-svh flex-col justify-center gap-10 overflow-hidden px-6 pt-16 pb-56 sm:gap-12 sm:px-12 sm:py-16 lg:px-20">
      <Light level={1} className="-right-[60%] -bottom-[24rem] -z-20 size-[40rem] max-w-none sm:-right-[8%] sm:-bottom-[30%] sm:size-[64rem]" />
      <Image
        src="/brand/mark-white.svg" alt="" width={900} height={900} unoptimized
        className="absolute -right-64 -bottom-96 -z-10 size-[40rem] max-w-none drop-shadow-[0_0_28px_rgb(11_20_24/0.13)] sm:-right-40 sm:-bottom-52 sm:size-[58rem]"
      />
      <h2 className="max-w-4xl text-4xl font-medium tracking-tight text-balance sm:text-7xl">Every repair, all the way to the invoice.</h2>
      <div className="flex flex-col gap-x-20 gap-y-8 sm:flex-row">
        <Figure tone="alert" value={whole(totals.lost)} label="never billed on 27 July 2026. An average weekday is about €770." />
        {/* Yearly figure and average: docs/key-figures.md, from scripts/audit_levers.py, section H. */}
        <Figure tone="alert" value="€185k" label="of finished work never billed, every year." />
      </div>
      <div className="flex flex-col items-start gap-3">
        <OpenTheApp className="min-h-18 w-full px-10 text-xl sm:w-auto" />
        <p className="text-base text-ink">The real product, on Brévane’s data. No login.</p>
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
