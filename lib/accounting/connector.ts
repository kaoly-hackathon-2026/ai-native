import type { Branch } from "@/lib/types";

/** One invoice line of an accounting export, whatever the software. Amounts in euros, dates in YYYY-MM-DD. */
export interface AccountingRow {
  number: string;
  issuedOn: string;
  customerId: string;
  /** Sage only. */
  customerLabel: string;
  nature: string;
  jobId: string;
  /** Sage only. */
  contractId: string;
  exclVat: number;
  vat: number;
  inclVat: number;
  dueOn: string;
  paidOn: string | null;
  reminders: number;
}

/**
 * Writes and reads a file in the exact format of one accounting software's invoice export, ready to import.
 * A live link (Chift and a local agent) would implement the same interface: nothing else changes.
 */
export interface Connector {
  software: "Sage" | "EBP";
  branch: Branch;
  /** "File for Sage". Never "connected": it is a file a person imports. */
  label: string;
  fileName(rows: AccountingRow[]): string;
  write(rows: AccountingRow[]): string;
  read(file: string): AccountingRow[];
}
