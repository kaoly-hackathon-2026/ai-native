import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { connectorFor, nextNumber, rowOf } from "@/lib/accounting";
import type { Invoice } from "@/lib/types";

const exportFile = (name: string) => readFileSync(join(process.cwd(), "data", "finance", name), "utf8");
const invoice: Invoice = { stopId: "PLAN-2026-0012", lines: [], totalExclVat: 1176.03, vat: 235.21, totalInclVat: 1411.24, covered: [], toCheck: [] };

describe.each([
  { branch: "Paris" as const, file: "factures_idf_sage.csv", label: "File for Sage", number: "FA2026-015482" },
  { branch: "Lyon" as const, file: "factures_lyon_ebp.csv", label: "File for EBP", number: "LY-F2026-04663" },
])("$label", ({ branch, file, label, number }) => {
  const connector = connectorFor(branch);
  const original = exportFile(file);
  const row = rowOf({ invoice, number, customerId: branch === "Paris" ? "CLI-10000" : "411LY0100", issuedOn: "2026-12-01" });
  const written = connector.write([row]);

  it("is labelled for the software it goes into", () => expect(connector.label).toBe(label));

  it("reads every line of Brévane's own export", () => {
    const rows = connector.read(original);
    expect(rows).toHaveLength(original.trim().split("\n").length - 1);
    expect(rows.every((r) => /^\d{4}-\d{2}-\d{2}$/.test(r.issuedOn) && /^\d{4}-\d{2}-\d{2}$/.test(r.dueOn) && Number.isFinite(r.inclVat))).toBe(true);
  });

  it("writes the export's header, separator and line endings", () => {
    expect(written.split("\r\n")[0]).toBe(original.split("\r\n")[0]);
    expect(written.endsWith("\r\n")).toBe(true);
    expect(written.startsWith("\uFEFF")).toBe(original.startsWith("\uFEFF"));
  });

  it("reads back what it wrote, with the same function as the export", () => {
    expect(connector.read(written)).toEqual([row]);
    expect(row).toMatchObject({ exclVat: 1176.03, inclVat: 1411.24, dueOn: "2026-12-31", jobId: "PLAN-2026-0012" });
  });
});

describe("accounting files", () => {
  it("writes numbers the way each export does", () => {
    const row = rowOf({ invoice, number: "X", customerId: "C", issuedOn: "2026-12-01" });
    expect(connectorFor("Paris").write([row])).toContain(",1176.03,235.21,1411.24,2026-12-31,,0");
    expect(connectorFor("Lyon").write([row])).toContain(";01/12/2026;C;INTERVENTION;PLAN-2026-0012;1 176,03;1 411,24;31/12/2026;;");
  });

  it("continues the export's invoice numbering", () => {
    expect(nextNumber("FA2026-015481", 1)).toBe("FA2026-015482");
    expect(nextNumber("LY-F2026-04662", 2)).toBe("LY-F2026-04664");
  });
});
