import "server-only";
import { dayTotals, engineInvoice, recordedVisits, REPLAY_DATE, type ReplayVisit } from "./day";

/** The repair the film follows: in Givors, van LMA fits a compressor, and Brévane bills only the labour. */
export const FOCUS = "LY26-3228";

/** The slip's French words, in English. Written by us for this one slip; the French original is shown as written. */
const MEANING: Record<string, string> = {
  [FOCUS]: "Found: door, seal. Hermetic compressor dead, replaced. Tested, OK.",
};

/** Everything the film says with a figure, read from the visits and from our engine. Nothing is typed in a component. */
export interface FilmFacts {
  focus: {
    id: string;
    van: string;
    city: string;
    customer: string;
    frenchReport: string;
    meaning: string;
    /** What Brévane billed, and how many days after the visit. */
    invoiced: number;
    lateDays: number | null;
    /** Brévane's invoice, line by line: what it says. */
    sent: { label: string; total: number }[];
    /** What never reached the invoice. */
    missing: { label: string; total: number }[];
    lost: number;
    /** Our engine's invoice from the same report. */
    lines: { label: string; total: number }[];
    engine: number;
  };
  lyon: { vans: number; visits: number; lost: number };
  paris: { visits: number; lost: number };
  day: ReturnType<typeof dayTotals>;
}

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);

export function filmFacts(visits: ReplayVisit[]): FilmFacts {
  const recorded = recordedVisits().find((v) => v.id === FOCUS);
  const visit = visits.find((v) => v.id === FOCUS);
  if (!recorded || !visit || recorded.invoiced === null || !recorded.van) throw new Error(`The film needs visit ${FOCUS}, signed and invoiced`);
  const invoice = engineInvoice(recorded);
  const lines = invoice.lines.map(({ label, total }) => ({ label, total }));
  // Brévane's invoice carries the lines it was paid for, in order, up to its amount: the rest never reached it.
  let left = recorded.invoiced;
  const sent: FilmFacts["focus"]["sent"] = [];
  const missing: FilmFacts["focus"]["missing"] = [];
  for (const line of lines) {
    if (line.total <= left + 0.005) {
      sent.push(line);
      left -= line.total;
    } else missing.push(line);
  }
  const of = (branch: string) => visits.filter((v) => v.branch === branch);
  const sum = (list: ReplayVisit[]) => Math.round(list.reduce((total, v) => total + v.lost, 0) * 100) / 100;
  return {
    focus: {
      id: FOCUS,
      van: recorded.van,
      city: recorded.city,
      customer: recorded.customer,
      frenchReport: recorded.frenchReport,
      meaning: MEANING[FOCUS] ?? "",
      invoiced: recorded.invoiced,
      lateDays: recorded.invoicedOn ? daysBetween(REPLAY_DATE, recorded.invoicedOn) : null,
      sent,
      missing,
      lost: recorded.lost,
      lines,
      engine: invoice.totalExclVat,
    },
    lyon: { vans: new Set(of("Lyon").map((v) => v.van).filter(Boolean)).size, visits: of("Lyon").length, lost: sum(of("Lyon")) },
    paris: { visits: of("Paris").length, lost: sum(of("Paris")) },
    day: dayTotals(visits),
  };
}
