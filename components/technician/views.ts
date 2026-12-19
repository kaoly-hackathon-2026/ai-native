// What the technician and customer screens are allowed to see, in plain words. Shared by server and client.

import type { Suggestion } from "@/lib/types";

export interface Words {
  en: string;
  fr: string;
}

export interface PartPlace {
  name: Words;
  /** Units in this technician's van, in the home branch's warehouse and in the other branch's. */
  inVan: number;
  warehouse: number;
  otherBranch: number;
  otherBranchName: string;
  /** The dispatcher noted that this part arrived for this very job: it waits at the warehouse, outside the stock count. */
  arrivedForThisJob?: boolean;
}

export interface MachineView {
  /** Random code of the QR label, never an internal ID. */
  token: string;
  name: Words;
  brand: string;
  model: string;
  place: Words;
  installedYear: number | null;
}

export interface StopView {
  id: string;
  slot: string;
  urgent: boolean;
  /** Breakdown, return visit... */
  reason: Words;
  customer: string;
  address: string;
  directionsUrl: string;
  machine: MachineView | null;
  /** The planned machine's ID, never shown: it tells the report whether the technician speaks of this machine. */
  machineId: string | null;
  /** The customer's own words, in French, when the data has them. */
  customerWords: string | null;
  /** Their English translation, or null when there are no words or the translation failed. */
  customerWordsInEnglish: string | null;
  partToBring: PartPlace | null;
  /** The one thing to offer the customer once the job is reported, chosen by the engine from the machine's facts. */
  suggestion: Suggestion | null;
  /** An earlier return may already have done this repair. Only a notice: the office decides, the trip stays. */
  mayBeDone: { date: string; invoiced: boolean } | null;
  /** The part this van lacks is in a colleague's van today. */
  colleagueWithPart: { firstName: string; technicianId: string; area: string } | null;
}

/**
 * The stop on screen, then the others still to do. A stop being reported stays on screen although its report
 * is already saved: the technician has yet to make the suggestion to the customer.
 */
export function stopsLeft<T extends { id: string }>(stops: T[], reported: ReadonlySet<string>, reporting: string | null): T[] {
  const left = stops.filter((stop) => !reported.has(stop.id) && stop.id !== reporting);
  const held = stops.find((stop) => stop.id === reporting);
  return held ? [held, ...left] : left;
}

export interface CustomerMachineView {
  machine: MachineView;
  customer: string;
  nextVisit: { date: string; slot: string } | null;
  /** When a technician last came for this machine, and how it ended. No detail: this page opens for anyone who scans the label. */
  lastVisit: { date: string; outcome: Words } | null;
}

export interface PastVisitView {
  date: string | null;
  reason: Words;
  outcome: Words;
  frenchReport: string;
  parts: Words[];
}

/** The manufacturer's parts warranty on this machine, counted from its installation. */
export interface MachineWarranty {
  manufacturer: string;
  endsOn: string;
  running: boolean;
}

export interface TechnicianMachineView {
  contract: Words;
  /** Null when the brand is not in the warranty memo or the installation date is unknown. */
  warranty: MachineWarranty | null;
  history: PastVisitView[];
  /** Earlier parts fitted on this machine and where they are today, to know what to bring. */
  usualParts: PartPlace[];
}
