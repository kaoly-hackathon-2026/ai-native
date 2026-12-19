import { describe, expect, it } from "vitest";
import { runProof } from "@/lib/proof/run";

describe("the checks behind /proof", () => {
  const result = runProof();

  it("passes every check on today's data", () => {
    expect(result.checks.filter((c) => !c.pass).map((c) => `${c.title}: ${c.obtained}`)).toEqual([]);
  });

  it("computes the headline from the run", () => {
    expect(result.invoices.paris).toEqual({ matched: 119, total: 120 });
    expect(result.invoices.lyonContractIgnored).toBe(62);
    expect(result.invoices.rows.reduce((sum, r) => sum + r.total, 0)).toBe(300);
  });

  it("times each check and stamps the run", () => {
    expect(Date.parse(result.ranAt)).not.toBeNaN();
    for (const check of result.checks) expect(check.ms).toBeGreaterThanOrEqual(0);
  });
});
