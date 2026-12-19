import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { contractsOfCustomer, getContract, getMachine, getPart } from "@/lib/data";
import { calculateInvoice } from "@/lib/engine/invoice";
import { isRunning } from "@/lib/engine/rules";
import type { Branch, Invoice, Outcome, Part, VisitType } from "@/lib/types";

export const REPLAY_DATE = "2026-07-27";

/** One visit of the day, as scripts/build_replay.py reads it in the exports. Amounts exclude VAT. */
export interface RecordedVisit {
  id: string;
  branch: Branch;
  /** The technician's code or initials. Null when nobody signed. */
  van: string | null;
  customerId: string;
  customer: string;
  city: string;
  lat: number;
  lon: number;
  type: VisitType;
  outcome: Outcome;
  machineId: string | null;
  /** Minutes since midnight. */
  start: number;
  durationMin: number;
  /** False in Lyon: paper slips carry no time. */
  timeRecorded: boolean;
  frenchReport: string;
  /** Every part named by the technician, in the parts log or only in the report. */
  parts: { ref: string; quantity: number }[];
  forgottenPart: string | null;
  owed: number;
  invoiced: number | null;
  invoicedOn: string | null;
  lost: number;
}

/** The same visit, with what our engine bills from the same report. Only what the screen needs. */
export interface ReplayVisit extends Pick<RecordedVisit, "id" | "branch" | "van" | "customer" | "city" | "lat" | "lon" | "start" | "durationMin" | "timeRecorded" | "frenchReport" | "invoiced" | "invoicedOn" | "lost"> {
  work: string;
  machine: string | null;
  engine: number;
  /** What the engine leaves to a human. */
  toCheck: boolean;
}

export const recordedVisits = () => JSON.parse(readFileSync(join(process.cwd(), "app-data", "replay.json"), "utf8")) as RecordedVisit[];

export function engineInvoice(visit: RecordedVisit): Invoice {
  const machine = visit.machineId ? getMachine(visit.machineId) : null;
  const contract = machine
    ? machine.contractId && getContract(machine.contractId)
    : contractsOfCustomer(visit.customerId).find((c) => isRunning(c, REPLAY_DATE));
  return calculateInvoice({
    stop: { id: visit.id, date: REPLAY_DATE, branch: visit.branch, type: visit.type },
    report: { outcome: visit.outcome, durationMin: visit.durationMin, parts: visit.parts.map((p) => ({ ...p, quote: p.ref })) },
    machine,
    contract: contract || null,
    parts: visit.parts.map((p) => getPart(p.ref)).filter((p): p is Part => p !== null),
  });
}

/** The job in plain words: never a part number or a code. */
function workDone(visit: RecordedVisit): string {
  const part = visit.parts[0] && getPart(visit.parts[0].ref);
  const name = part?.name.replace(/ \d+$/, "").replace(/ \(kg\)/, "");
  if (visit.outcome === "customer_absent") return "Nobody was there";
  if (visit.type === "installation") return "New machine installed";
  if (visit.outcome === "part_needed") return "Diagnosed, waiting for a part";
  if (visit.outcome === "quote_needed") return "Too old to repair, quote needed";
  if (visit.outcome === "unresolved") return "Not fixed yet";
  return name ? (part?.family === "FLUID" ? "Refrigerant topped up" : `${name} replaced`) : "Fixed on site";
}

export function replayVisits(): ReplayVisit[] {
  return recordedVisits().map((v) => {
    const machine = v.machineId ? getMachine(v.machineId) : null;
    const invoice = engineInvoice(v);
    const { id, branch, van, customer, city, lat, lon, start, durationMin, timeRecorded, frenchReport, invoiced, invoicedOn, lost } = v;
    return {
      id, branch, van, customer, city, lat, lon, start, durationMin, timeRecorded, frenchReport, invoiced, invoicedOn, lost,
      work: workDone(v), machine: machine && `${machine.type}, ${machine.brand}`, engine: invoice.totalExclVat, toCheck: invoice.toCheck.length > 0,
    };
  });
}

/** Adds up the day, and explains the gap between our total and Brévane's. */
export function dayTotals(visits: ReplayVisit[]) {
  const sum = (amount: (v: ReplayVisit) => number) => Math.round(visits.reduce((total, v) => total + amount(v), 0) * 100) / 100;
  return {
    visits: visits.length,
    invoiced: sum((v) => v.invoiced ?? 0),
    engine: sum((v) => v.engine),
    lost: sum((v) => v.lost),
    overcharged: sum((v) => Math.max((v.invoiced ?? 0) - v.engine, 0)),
    unsure: sum((v) => Math.max(v.engine - (v.invoiced ?? 0) - v.lost, 0)),
  };
}
