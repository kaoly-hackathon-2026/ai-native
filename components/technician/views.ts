// What the technician and customer screens are allowed to see, in plain words. Shared by server and client.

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
  /** Replaced today, the manufacturer would pay it back. Only known for parts of a scanned machine. */
  underWarranty?: boolean;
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
  /** The customer's own words, in French, when the data has them. */
  customerWords: string | null;
  partToBring: PartPlace | null;
}

export interface CustomerMachineView {
  machine: MachineView;
  customer: string;
  nextVisit: { date: string; slot: string } | null;
}

export interface PastVisitView {
  date: string | null;
  reason: Words;
  outcome: Words;
  frenchReport: string;
  parts: Words[];
}

/** The manufacturer's parts warranty on this machine today, from the engine (package B). */
export type MachineWarranty =
  | { status: "running"; manufacturer: string; endsOn: string }
  | { status: "ended"; manufacturer: string; endsOn: string }
  | { status: "unknown"; manufacturer: string; reason: "no_installation_date" | "not_in_memo" };

export interface TechnicianMachineView {
  contract: Words;
  warranty: MachineWarranty;
  history: PastVisitView[];
  /** Earlier parts fitted on this machine and where they are today, to know what to bring. */
  usualParts: PartPlace[];
}
