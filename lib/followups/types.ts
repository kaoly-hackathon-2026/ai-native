import type { Branch, Outcome, Plan, VisitType } from "@/lib/types";

/** Facts collected by scripts/build_followups.py from Brévane's exports. No sentence in here. */
export interface OverdueInvoice {
  number: string;
  branch: Branch;
  customerId: string | null;
  nature: string;
  jobId: string | null;
  issuedOn: string;
  dueOn: string;
  exclVat: number;
  inclVat: number;
  /** Reminders recorded in Sage or EBP. */
  reminders: number;
  /** Group name when the customer belongs to a chain. */
  chain: string | null;
  /** The customer's email to compta@ saying the invoice is wrong. Open while the invoice is unpaid. */
  dispute: { on: string; french: string; english: string | null } | null;
}

export interface WaitingQuote {
  id: string;
  branch: Branch;
  customerId: string;
  requestedOn: string;
  sentOn: string;
  /** In French, as typed in the quotes file. */
  subject: string;
  origin: string;
  exclVat: number;
  jobId: string | null;
}

export interface ContractFollowUp {
  id: string;
  /** "ending": express renewal within 90 days. "lapsed": ended unsigned, customer still serviced. */
  kind: "ending" | "lapsed";
  branch: Branch;
  customerId: string;
  plan: Plan;
  machines: number;
  yearlyPrice: number;
  endsOn: string;
  visitsSince: number;
  billedSince: number;
}

/** A contract customer's visit that Brévane billed above what the contract allows (audit_losses.py, section 2). */
export interface OverchargedVisit {
  invoice: string;
  branch: Branch;
  customerId: string;
  visitId: string;
  date: string;
  type: VisitType;
  outcome: Outcome;
  durationMin: number | null;
  machineId: string;
  parts: { ref: string; quantity: number }[];
  invoicedExclVat: number;
  paid: boolean;
  /** The customer's email to compta@ about this invoice: date and subject only. */
  dispute: { on: string; subject: string } | null;
}

export interface FollowUpFacts {
  exportedOn: string;
  invoices: OverdueInvoice[];
  quotes: WaitingQuote[];
  contracts: ContractFollowUp[];
  creditNotes: OverchargedVisit[];
  /** Finished work never billed over the last 12 closed months. */
  neverBilled: { paris: number; lyon: number; forgottenParts: number; total: number; from: string; to: string };
  lastInvoiceNumber: Record<Branch, string>;
}

export type DraftKind = "reminder" | "quote" | "renewal" | "win_back" | "credit_note";
export type Tone = "gentle" | "firm" | "final";

/** A message ready for a person to approve, edit or dismiss. */
export interface Draft {
  /** Stable, so that a review event finds its draft again. */
  id: string;
  kind: DraftKind;
  branch: Branch;
  customerName: string;
  /** What is at stake, in euros: incl. VAT for invoices, excl. VAT for quotes, a year of contract. */
  stake: number;
  stakeLabel: string;
  /** Already chased twice or more: one more email rarely helps, so it comes after everything else. */
  later: boolean;
  /** For the office, in English. */
  title: string;
  why: string;
  /** To the customer. */
  french: string;
  /** The same message, for the jury. */
  english: string;
}

/** Overdue invoices that a person handles: never chased automatically. */
export interface SetAside {
  disputes: { invoice: OverdueInvoice; customerName: string; heldInvoices: number; heldInclVat: number }[];
  chains: { name: string; invoices: number; inclVat: number }[];
}

export interface FollowUpTotals {
  overdue: { count: number; inclVat: number };
  neverChased: { count: number; inclVat: number };
  reminders: { count: number; inclVat: number };
  disputes: { count: number; inclVat: number };
  chains: { count: number; inclVat: number };
  quotes: { count: number; exclVat: number };
  /** Overdue installation and deposit invoices that get a reminder: few, and most of the money. */
  large: { count: number; inclVat: number; neverChased: number };
  creditNotes: { count: number; exclVat: number; disputed: number };
  ending: { count: number; yearly: number };
  lapsed: { count: number; yearly: number };
}
