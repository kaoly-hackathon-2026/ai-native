import { describe, expect, it } from "vitest";
import { checkInvoices, GAPS } from "@/lib/proof/gaps";
import type { Branch } from "@/lib/types";

/** 300 real invoiced visits drawn by scripts/build_invoice_cases.py, with Brévane's own invoice amount.
 *  The gap classifier lives in lib/proof/gaps.ts: the /proof page runs the same code. */
const results = checkInvoices();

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
    const count = (branch: Branch) => Object.fromEntries(GAPS.map((gap) => [gap, gaps.filter((r) => r.gap === gap && r.c.branch === branch).length]));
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
