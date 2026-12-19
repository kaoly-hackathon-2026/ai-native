import "server-only";
import { getPart } from "@/lib/data";
import { dayTotals, engineInvoice, recordedVisits, REPLAY_DATE, type ReplayVisit } from "./day";

/** The repair the film follows: in Givors, van LMA fits a compressor, and Brévane bills only the labour. */
export const FOCUS = "LY26-3228";

/** The slip's French words, in English. Written by us for this one slip; the French original is shown as written. */
const MEANING: Record<string, string> = {
  [FOCUS]: "Found: door, seal. Hermetic compressor dead, replaced. Tested, OK.",
};

/**
 * The customer's request for this job, as Lyon's export has it (data/interventions/interventions_lyon.csv: "Date demande", "Panne signalée", "Matériel").
 * The original exports are not deployed, so these fields are copied here; tests/replay/film.test.ts compares them with the export.
 */
export const CALL = { openedOn: "2026-07-13", at: "17:00", words: "joint de porte arrache sur la vitrine pâtisserie", machineWords: "la vitrine réserve" };
/** The customer's French words, in English. Written by us; the French original is shown as written. */
const CALL_MEANING = "The door seal is torn off the pastry display case.";

/** Finished work never billed in a year, and on an average weekday: docs/key-figures.md, from scripts/audit_levers.py (section H) and scripts/build_replay.py. */
export const YEAR = { lost: 185_000, weekday: 770 };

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
  /** The request that opened the job, and how long the customer waited for the visit. */
  call: { openedOn: string; at: string; words: string; meaning: string; machineWords: string; waitDays: number };
  /** The part the technician fitted, by its name. */
  part: { name: string };
  /** A return visit: a second trip for the same breakdown. */
  returnVisit: boolean;
  day27: string;
  year: typeof YEAR;
  lyon: { vans: number; visits: number; lost: number; lostVisits: number };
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
  const part = getPart(recorded.forgottenPart ?? recorded.parts[0]?.ref ?? "");
  if (!part) throw new Error(`The film needs the part fitted on ${FOCUS}`);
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
    call: { ...CALL, meaning: CALL_MEANING, waitDays: daysBetween(CALL.openedOn, REPLAY_DATE) },
    part: { name: part.name },
    returnVisit: recorded.type === "return",
    day27: REPLAY_DATE,
    year: YEAR,
    lyon: { vans: new Set(of("Lyon").map((v) => v.van).filter(Boolean)).size, visits: of("Lyon").length, lost: sum(of("Lyon")), lostVisits: of("Lyon").filter((v) => v.lost > 0).length },
    paris: { visits: of("Paris").length, lost: sum(of("Paris")) },
    day: dayTotals(visits),
  };
}
