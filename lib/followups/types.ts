import type { Branch, Plan } from "@/lib/types";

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

export interface FollowUpFacts {
  exportedOn: string;
  invoices: OverdueInvoice[];
  quotes: WaitingQuote[];
  contracts: ContractFollowUp[];
  /** Finished work never billed over the last 12 closed months. */
  neverBilled: { paris: number; lyon: number; forgottenParts: number; total: number; from: string; to: string };
  lastInvoiceNumber: Record<Branch, string>;
}

export type DraftKind = "reminder" | "quote" | "renewal" | "win_back";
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
  ending: { count: number; yearly: number };
  lapsed: { count: number; yearly: number };
}
