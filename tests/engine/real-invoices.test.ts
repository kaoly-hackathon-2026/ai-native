import { describe, expect, it } from "vitest";
import { contractsOfCustomer, getContract, getMachine, getPart } from "@/lib/data";
import { calculateInvoice, type InvoiceInput } from "@/lib/engine/invoice";
import { isRunning } from "@/lib/engine/rules";
import type { Branch, Outcome, Part, VisitType } from "@/lib/types";
import cases from "./invoice-cases.json";

/** 300 real invoiced visits drawn by scripts/build_invoice_cases.py, with Brévane's own invoice amount. */
interface Case {
  id: string;
  customerId: string;
  branch: Branch;
  date: string;
  type: VisitType;
  outcome: Outcome;
  durationMin: number | null;
  machineId: string | null;
  parts: { ref: string; quantity: number }[];
  /** As audit_losses.py reads it: a plan, "hors" (no contract) or "inconnu" (machine unknown at a customer with a contract). */
  plan: string;
  invoiced: number;
}

/** Why Brévane's invoice differs from the rules. Every gap must fall in one of these, or the test fails. */
type Gap = "machine unknown" | "contract ignored" | "labour forgotten" | "part missing from the parts log";

function inputOf(c: Case): InvoiceInput {
  const machine = c.machineId ? getMachine(c.machineId) : null;
  const contract = machine
    ? (machine.contractId ? getContract(machine.contractId) : null)
    : (contractsOfCustomer(c.customerId).find((k) => isRunning(k, c.date)) ?? null);
  return {
    stop: { id: c.id, date: c.date, branch: c.branch, type: c.type },
    report: { outcome: c.outcome, durationMin: c.durationMin, parts: c.parts.map((p) => ({ ref: p.ref, quote: p.ref, quantity: p.quantity })) },
    machine,
    contract,
    parts: c.parts.map((p) => getPart(p.ref)).filter((p): p is Part => p !== null),
  };
}

const close = (a: number, b: number) => Math.abs(a - b) <= 1;

function explain(c: Case, input: InvoiceInput): Gap | null {
  // Nobody wrote which machine was repaired: the engine applies the customer's contract and asks, Brévane sometimes did not.
  if (!input.machine) return "machine unknown";
  const withoutContract = calculateInvoice({ ...input, machine: input.machine && { ...input.machine, contractId: null }, contract: null });
  if (close(withoutContract.totalExclVat, c.invoiced)) return "contract ignored";
  const owed = calculateInvoice(input);
  const labour = owed.lines.filter((l) => l.label.startsWith("Labour")).reduce((sum, l) => sum + l.total, 0);
  if (labour > 0 && close(owed.totalExclVat - labour, c.invoiced)) return "labour forgotten";
  if (c.invoiced > withoutContract.totalExclVat) return "part missing from the parts log";
  return null;
}

const results = (cases as Case[]).map((c) => {
  const input = inputOf(c);
  const invoice = calculateInvoice(input);
  const match = close(invoice.totalExclVat, c.invoiced);
  return { c, invoice, match, gap: match ? null : explain(c, input) };
});

const share = (list: typeof results) => list.filter((r) => r.match).length / list.length;

describe("the engine against 300 real invoices", () => {
  it("covers both branches and every plan billed", () => {
    expect(results).toHaveLength(300);
    expect(new Set(results.map((r) => `${r.c.branch} ${r.c.plan}`)).size).toBe(9);
  });

  it("matches at least 99% of Paris invoices within €1, when the report names the machine", () => {
    expect(share(results.filter((r) => r.c.branch === "Paris" && r.c.machineId !== null))).toBeGreaterThanOrEqual(0.99);
  });

  it("matches every Lyon invoice without a contract", () => {
    expect(share(results.filter((r) => r.c.branch === "Lyon" && r.c.plan === "hors"))).toBe(1);
  });

  it("explains every gap: each is a billing mistake of Brévane's, listed in tests/engine/README.md", () => {
    const gaps = results.filter((r) => !r.match);
    expect(gaps.filter((r) => r.gap === null).map((r) => r.c.id)).toEqual([]);
    const count = (branch: Branch) => Object.fromEntries((["machine unknown", "contract ignored", "labour forgotten", "part missing from the parts log"] as Gap[]).map((gap) => [gap, gaps.filter((r) => r.gap === gap && r.c.branch === branch).length]));
    expect({ Paris: count("Paris"), Lyon: count("Lyon") }).toMatchInlineSnapshot(`
      {
        "Lyon": {
          "contract ignored": 62,
          "labour forgotten": 0,
          "machine unknown": 16,
          "part missing from the parts log": 5,
        },
        "Paris": {
          "contract ignored": 0,
          "labour forgotten": 1,
          "machine unknown": 5,
          "part missing from the parts log": 0,
        },
      }
    `);
  });

  it("flags every invoice it could not settle alone", () => {
    for (const r of results.filter((r) => r.c.machineId === null)) expect(r.invoice.toCheck.length).toBeGreaterThan(0);
  });
});
