import "server-only";
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { performance } from "node:perf_hooks";
import { allCustomers, allStops, allTechnicians, contractsOfCustomer, getContract, getCustomer, getMachine, getPart, getStop, visitsOfCustomer } from "@/lib/data";
import { calculateInvoice } from "@/lib/engine/invoice";
import { chooseSuggestion } from "@/lib/engine/suggestion";
import { checkWarranty } from "@/lib/engine/warranty";
import { recordedVisits } from "@/lib/replay/day";
import type { Branch, Part, Report, Stop } from "@/lib/types";
import { checkInvoices, GAPS, inputOf, uncoveredInvoice, type Gap } from "./gaps";

export interface ProofCheck {
  group: "invoices" | "reference" | "data";
  title: string;
  /** Where the server read it, as a path in the repository. */
  source: string;
  expected: string;
  obtained: string;
  pass: boolean;
  ms: number;
}

export interface InvoiceRow {
  branch: Branch;
  plan: string;
  matched: number;
  total: number;
}

export interface ProofResult {
  /** When the server ran the checks, ISO 8601. */
  ranAt: string;
  ms: number;
  checks: ProofCheck[];
  invoices: {
    rows: InvoiceRow[];
    /** Paris invoices where the contract is known. */
    paris: { matched: number; total: number };
    gaps: { gap: Gap; paris: number; lyon: number }[];
    /** Lyon invoices that charged a contract customer for what the contract includes. */
    lyonContractIgnored: number;
    /** On gaps where the machine is known: Brévane billed this much more than the rules allow. */
    overbilled: number;
    underbilled: number;
  };
}

const PLAN_NAMES: Record<string, string> = { hors: "No contract", inconnu: "Machine not named" };
const planName = (plan: string) => PLAN_NAMES[plan] ?? plan;
const PLAN_ORDER = ["hors", "Essentiel", "Confort", "Premium", "inconnu"];
const n = (value: number) => value.toLocaleString("en-GB");
const eur = (value: number) => `€${value.toLocaleString("en-GB", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

function timed(group: ProofCheck["group"], title: string, source: string, run: () => Pick<ProofCheck, "expected" | "obtained" | "pass">): ProofCheck {
  const start = performance.now();
  try {
    return { group, title, source, ...run(), ms: Math.round((performance.now() - start) * 10) / 10 };
  } catch (error) {
    // A check that crashes is a failed check, shown as such.
    const reason = error instanceof Error ? error.message : "unknown error";
    return { group, title, source, expected: "the check runs", obtained: `it stopped: ${reason}`, pass: false, ms: Math.round((performance.now() - start) * 10) / 10 };
  }
}

const reportOf = (durationMin: number, ref: string): Report => ({
  transcript: "", machineId: null, outcome: "resolved", durationMin, parts: [{ ref, quote: ref, quantity: 1 }], nextStep: null, question: null,
});

function invoiceFor(stop: Stop, durationMin: number, ref: string) {
  const machine = getMachine(stop.machineId);
  const contract = machine?.contractId ? getContract(machine.contractId) : null;
  return calculateInvoice({ stop, report: reportOf(durationMin, ref), machine, contract, parts: [getPart(ref)].filter((p): p is Part => p !== null) });
}

/** Initials as Lyon's paper slips write them: first letter of the first name, first two of the last name. */
const initials = (first: string, last: string) => `${first[0] ?? ""}${last.slice(0, 2)}`.normalize("NFD").replace(/\p{M}/gu, "").toUpperCase();

/** Runs every check on what the server holds now. No AI model, nothing written in advance: change a rule and the result changes. */
export function runProof(): ProofResult {
  const start = performance.now();
  const ranAt = new Date().toISOString();
  const checks: ProofCheck[] = [];

  // ---------- Real invoices ----------
  let results: ReturnType<typeof checkInvoices> = [];
  checks.push(
    timed("invoices", "Real invoices priced again by the engine", "tests/engine/invoice-cases.json", () => {
      results = checkInvoices();
      const kinds = new Set(results.map((r) => `${r.c.branch} ${r.c.plan}`)).size;
      return { expected: "300 invoices, both branches, every contract billed", obtained: `${results.length} invoices, ${kinds} branch and contract pairs`, pass: results.length === 300 && kinds === 9 };
    }),
  );
  const rows: InvoiceRow[] = [];
  for (const branch of ["Paris", "Lyon"] as Branch[]) {
    for (const plan of PLAN_ORDER) {
      const list = results.filter((r) => r.c.branch === branch && r.c.plan === plan);
      if (list.length) rows.push({ branch, plan: planName(plan), matched: list.filter((r) => r.match).length, total: list.length });
    }
  }
  // "Contract known": the machine is named, or the customer has no contract at all, so the rules have everything they need.
  const parisNamed = results.filter((r) => r.c.branch === "Paris" && r.c.plan !== "inconnu");
  const paris = { matched: parisNamed.filter((r) => r.match).length, total: parisNamed.length };
  const missed = results.filter((r) => !r.match);
  const gaps = GAPS.map((gap) => ({
    gap,
    paris: missed.filter((r) => r.gap === gap && r.c.branch === "Paris").length,
    lyon: missed.filter((r) => r.gap === gap && r.c.branch === "Lyon").length,
  }));
  let overbilled = 0;
  let underbilled = 0;
  for (const r of missed.filter((r) => r.c.machineId !== null)) {
    const difference = r.c.invoiced - r.invoice.totalExclVat;
    if (difference > 0) overbilled += difference;
    else underbilled -= difference;
  }

  const source = "tests/engine/invoice-cases.json";
  checks.push(
    timed("invoices", "Paris invoices reproduced within €1, contract known", source, () => ({
      expected: "at least 99%",
      obtained: `${paris.matched} of ${paris.total}`,
      pass: paris.total > 0 && paris.matched / paris.total >= 0.99,
    })),
    timed("invoices", "Lyon invoices without a contract reproduced within €1", source, () => {
      const list = results.filter((r) => r.c.branch === "Lyon" && r.c.plan === "hors");
      const matched = list.filter((r) => r.match).length;
      return { expected: "all of them", obtained: `${matched} of ${list.length}`, pass: list.length > 0 && matched === list.length };
    }),
    timed("invoices", "Every gap has a known reason", source, () => {
      const unexplained = missed.filter((r) => r.gap === null);
      return {
        expected: "no gap without a reason",
        obtained: unexplained.length ? `${unexplained.length} unexplained: ${unexplained.slice(0, 3).map((r) => r.c.id).join(", ")}` : `${missed.length} gaps, all explained`,
        pass: unexplained.length === 0,
      };
    }),
    timed("invoices", "Visits that do not name the machine go to a person", source, () => {
      const list = results.filter((r) => r.c.machineId === null);
      const flagged = list.filter((r) => r.invoice.toCheck.length > 0).length;
      return { expected: "every one flagged for checking", obtained: `${flagged} of ${list.length} flagged`, pass: flagged === list.length };
    }),
    timed("invoices", "Lyon contract invoices that ignored the contract, checked one by one", source, () => {
      const list = missed.filter((r) => r.gap === "contract ignored");
      const confirmed = list.filter((r) => uncoveredInvoice(inputOf(r.c)).totalExclVat > r.invoice.totalExclVat).length;
      return { expected: "the contract lowers every one of them", obtained: `${confirmed} of ${list.length}`, pass: confirmed === list.length };
    }),
  );

  // ---------- Reference cases: expected values from docs/work-packages/contract.md ----------
  const contract = "docs/work-packages/contract.md";
  checks.push(
    timed("reference", "LY26-3228: compressor billed €86 in Lyon", contract, () => {
      const invoice = calculateInvoice({
        stop: { id: "LY26-3228", date: "2026-07-27", branch: "Lyon", type: "return" },
        report: reportOf(55, "COMP-KAL-114"),
        machine: null,
        contract: null,
        parts: [getPart("COMP-KAL-114")].filter((p): p is Part => p !== null),
      });
      return { expected: `${eur(804.11)} excl. VAT`, obtained: `${eur(invoice.totalExclVat)} excl. VAT`, pass: invoice.totalExclVat === 804.11 };
    }),
    timed("reference", "PLAN-2026-0012: ice machine pump, Lyon", contract, () => {
      const stop = getStop("PLAN-2026-0012");
      const machine = stop && getMachine(stop.machineId);
      const customer = stop && getCustomer(stop.customerId);
      if (!stop || !machine || !customer) return { expected: `${eur(176.03)}, suggest a replacement`, obtained: "visit not found", pass: false };
      const total = invoiceFor(stop, 45, "POMPE-FRI-128").totalExclVat;
      const suggestion = chooseSuggestion({ machine, customer, contracts: contractsOfCustomer(stop.customerId), visits: visitsOfCustomer(stop.customerId) });
      const kind = suggestion?.kind === "replacement" ? "suggest a replacement" : suggestion ? `suggest something else (${suggestion.kind})` : "no suggestion";
      return { expected: `${eur(176.03)}, suggest a replacement`, obtained: `${eur(total)}, ${kind}`, pass: total === 176.03 && suggestion?.kind === "replacement" };
    }),
    timed("reference", "PLAN-2026-0064: return visit under an Essentiel contract, Paris", contract, () => {
      const stop = getStop("PLAN-2026-0064");
      const machine = stop && getMachine(stop.machineId);
      const part = getPart("ELECV-POL-107");
      if (!stop || !machine || !part) return { expected: `${eur(55.78)}, warranty expired at 41 months`, obtained: "visit not found", pass: false };
      const total = invoiceFor(stop, 40, "ELECV-POL-107").totalExclVat;
      const warranty = checkWarranty({ machine, part, date: stop.date });
      const months = warranty.reason.match(/(\d+) months old/)?.[1];
      return {
        expected: `${eur(55.78)}, warranty expired at 41 months`,
        obtained: `${eur(total)}, warranty ${warranty.eligible ? "still running" : "expired"}${months ? ` at ${months} months` : ""}`,
        pass: total === 55.78 && !warranty.eligible && months === "41",
      };
    }),
  );

  // ---------- Data traps, on what the server holds in app-data/ ----------
  checks.push(
    timed("data", "Each past visit appears once", "app-data/visits/", () => {
      const folder = join(process.cwd(), "app-data", "visits");
      const seen = new Set<string>();
      let rows = 0;
      for (const file of readdirSync(folder)) {
        const shard = JSON.parse(readFileSync(join(folder, file), "utf8")) as Record<string, { id: string }[]>;
        for (const visits of Object.values(shard)) for (const v of visits) {
          rows += 1;
          seen.add(v.id);
        }
      }
      return { expected: "no visit number twice", obtained: `${n(rows)} visits, ${n(rows - seen.size)} repeated`, pass: rows > 0 && rows === seen.size };
    }),
    timed("data", "Lyon initials shared by two technicians", "app-data/technicians.json", () => {
      const byInitials = Map.groupBy(allTechnicians().filter((t) => t.branch === "Lyon"), (t) => initials(t.firstName, t.lastName));
      const shared = [...byInitials].filter(([, list]) => list.length > 1).map(([code]) => code).sort();
      return { expected: "DDE and LMA", obtained: shared.length ? shared.join(" and ") : "none", pass: shared.join(",") === "DDE,LMA" };
    }),
    timed("data", "Slips signed with a shared initial are never given to one person", "app-data/replay.json", () => {
      const shared = new Set(["LMA", "DDE"]);
      const signed = recordedVisits().filter((v) => v.branch === "Lyon" && v.van !== null && shared.has(v.van));
      const ids = new Set(allTechnicians().map((t) => t.id));
      const assigned = signed.filter((v) => ids.has(v.van ?? "")).length;
      return { expected: "kept as initials, none assigned", obtained: `${signed.length} slips, ${assigned} assigned`, pass: signed.length > 0 && assigned === 0 };
    }),
    timed("data", "Machine installation dates read", "app-data/machines.json", () => {
      const machines = JSON.parse(readFileSync(join(process.cwd(), "app-data", "machines.json"), "utf8")) as { installedOn: string | null }[];
      const dated = machines.filter((m) => m.installedOn !== null);
      const valid = (d: string) => /^\d{4}-\d{2}-\d{2}$/.test(d) && new Date(`${d}T00:00:00Z`).toISOString().startsWith(d) && d <= "2026-12-01";
      const bad = dated.filter((m) => !valid(m.installedOn!)).length;
      return {
        expected: "every date a real day before the export",
        obtained: `${n(dated.length - bad)} of ${n(dated.length)} dates valid, ${n(machines.length - dated.length)} machines have none`,
        pass: dated.length > 0 && bad === 0,
      };
    }),
    timed("data", "Duplicate Sellsy accounts linked only with proof", "app-data/customers.json", () => {
      const duplicates = allCustomers().filter((c) => c.id.startsWith("CLI-30"));
      const linked = duplicates.filter((c) => c.duplicateOf !== null);
      const broken = linked.filter((c) => !getCustomer(c.duplicateOf!) || getCustomer(c.duplicateOf!)!.duplicateOf !== null).length;
      const stopsOnDuplicate = allStops().filter((s) => linked.some((c) => c.id === s.customerId)).length;
      return {
        expected: "64 of 122 linked to their original",
        obtained: `${linked.length} of ${duplicates.length} linked${broken ? `, ${broken} to a missing account` : ""}${stopsOnDuplicate ? `, ${stopsOnDuplicate} visits still on a duplicate` : ""}`,
        pass: linked.length === 64 && duplicates.length === 122 && broken === 0 && stopsOnDuplicate === 0,
      };
    }),
  );

  return {
    ranAt,
    ms: Math.round(performance.now() - start),
    checks,
    invoices: {
      rows,
      paris,
      gaps,
      lyonContractIgnored: gaps.find((g) => g.gap === "contract ignored")?.lyon ?? 0,
      overbilled: Math.round(overbilled),
      underbilled: Math.round(underbilled),
    },
  };
}
