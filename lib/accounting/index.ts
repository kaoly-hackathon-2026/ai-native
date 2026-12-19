import type { Branch, Invoice } from "@/lib/types";
import type { AccountingRow, Connector } from "./connector";
import { ebp, sage } from "./files";

export type { AccountingRow, Connector } from "./connector";

/** Paris keeps Sage, Lyon keeps EBP: the two branches were never merged. */
export const connectorFor = (branch: Branch): Connector => (branch === "Paris" ? sage : ebp);

/** Days to pay a service call, as on every intervention invoice of both exports. */
export const PAYMENT_DAYS = 30;

/** "FA2026-015481" plus 2 gives "FA2026-015483": the numbering continues the export's. */
export function nextNumber(last: string, step: number): string {
  const [, prefix, digits] = /^(.*?)(\d+)$/.exec(last) ?? [];
  if (!digits) throw new Error(`Unknown invoice number ${last}`);
  return `${prefix}${String(Number(digits) + step).padStart(digits.length, "0")}`;
}

const addDays = (date: string, days: number) => new Date(Date.parse(date) + days * 86_400_000).toISOString().slice(0, 10);

/** The accounting line of an invoice a person approved. Amounts come from the engine, untouched. */
export function rowOf({ invoice, number, customerId, issuedOn }: { invoice: Invoice; number: string; customerId: string; issuedOn: string }): AccountingRow {
  return {
    number,
    issuedOn,
    customerId,
    customerLabel: "",
    nature: "intervention",
    jobId: invoice.stopId,
    contractId: "",
    exclVat: invoice.totalExclVat,
    vat: invoice.vat,
    inclVat: invoice.totalInclVat,
    dueOn: addDays(issuedOn, PAYMENT_DAYS),
    paidOn: null,
    reminders: 0,
  };
}
