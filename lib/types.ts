// Shared contract, explained in docs/work-packages/contract.md. Change it through its own small pull request.

export type Branch = "Paris" | "Lyon";
export type Plan = "Essentiel" | "Confort" | "Premium";
export type Priority = "P1" | "P2" | "P3";
export type VisitType = "breakdown" | "return" | "preventive" | "leak_check" | "installation" | "quote_visit";
export type Outcome = "resolved" | "part_needed" | "unresolved" | "quote_needed" | "customer_absent";

export interface Customer {
  id: string;
  name: string;
  branch: Branch;
  segment: string;
  address: string;
  postcode: string;
  city: string;
  lat: number;
  lon: number;
  approximatePosition: boolean;
  /** Original account when this one is a Sellsy duplicate. Visits and stops already point to the original. */
  duplicateOf: string | null;
}

export interface Machine {
  id: string;
  /** Random code printed on the QR label. */
  token: string;
  customerId: string;
  type: string;
  brand: string;
  model: string;
  installedOn: string | null;
  refrigerant: string | null;
  chargeKg: number | null;
  contractId: string | null;
  lastLeakCheck: string | null;
  location: string;
}

export interface Contract {
  id: string;
  customerId: string;
  plan: Plan;
  startsOn: string;
  endsOn: string | null;
  status: "active" | "lapsed" | "cancelled";
  renewal: "express" | "automatic";
  yearlyPrice: number;
  nextRenewalOn: string | null;
}

export interface Technician {
  id: string;
  firstName: string;
  lastName: string;
  branch: Branch;
  skill: "refrigeration" | "kitchen";
}

export interface Part {
  ref: string;
  name: string;
  frenchName: string;
  family: string;
  /** Null for universal parts. */
  brand: string | null;
  purchasePrice: number;
  salePrice: number;
  stockParis: number;
  stockLyon: number;
}

export interface Stop {
  id: string;
  date: string;
  slot: string;
  branch: Branch;
  customerId: string;
  machineId: string;
  type: VisitType;
  priority: Priority;
  technicianId: string;
  status: "in_progress" | "scheduled" | "waiting_for_part";
  expectedPart: string | null;
  originId: string | null;
  frenchNote: string;
}

export interface PastVisit {
  id: string;
  machineId: string | null;
  customerId: string;
  date: string | null;
  type: VisitType;
  frenchSymptom: string;
  outcome: Outcome;
  frenchReport: string;
  parts: string[];
}

/** What the voice step understood (package D). No amount in here. */
export interface Report {
  transcript: string;
  machineId: string | null;
  outcome: Outcome;
  durationMin: number | null;
  parts: { ref: string | null; quote: string; quantity: number }[];
  nextStep: string | null;
  /** One question only, when something is missing or unclear. */
  question: string | null;
}

/** What the engine calculates (package B). */
export interface InvoiceLine {
  label: string;
  quantity: number;
  unitPrice: number;
  total: number;
  /** The rule applied, in plain words, with its source. */
  rule: string;
}

export interface Invoice {
  stopId: string;
  lines: InvoiceLine[];
  totalExclVat: number;
  vat: number;
  totalInclVat: number;
  /** What the contract covers: shown at €0, with the reason. */
  covered: InvoiceLine[];
  toCheck: string[];
}

export interface Warranty {
  eligible: boolean;
  manufacturer: string;
  endsOn: string | null;
  claimBefore: string | null;
  expectedAmount: number;
  reason: string;
}

export interface Suggestion {
  kind: "replacement" | "win_back_contract" | "contract" | "leak_check";
  title: string;
  reason: string;
  indicativeAmount: number | null;
}

export type EventContent =
  /** signature: the customer's finger signature as SVG path data, drawn on the technician's phone. Its time is the event's own `at`. */
  | { kind: "reported"; stopId: string; report: Report; invoice: Invoice; signature?: string }
  | { kind: "suggestion_answered"; stopId: string; suggestion: Suggestion; answer: "interested" | "not_now" }
  | { kind: "breakdown_logged"; customerId: string; machineId: string | null; symptom: string; priority: Priority; parts: string[] }
  | { kind: "return_scheduled"; stopId: string }
  /** The office books a visit for a breakdown the phone assistant logged. `loggedId` is that event's id. */
  | { kind: "breakdown_scheduled"; loggedId: string; customerId: string; machineId: string | null; priority: Priority; branch: Branch; technicianId: string; date: string; slot: string }
  /** The office's answer to "this repair may already be done". Neither answer removes the stop: it only tells the technician. */
  | { kind: "trip_checked"; stopId: string; answer: "keep" | "already_done" }
  | { kind: "stops_grouped"; stopIds: string[]; date: string; technicianId: string }
  | { kind: "draft_reviewed"; draftId: string; action: "approved" | "edited" | "dismissed"; text: string | null };

export type LiveEvent = { id: string; at: string; author: string } & EventContent;
