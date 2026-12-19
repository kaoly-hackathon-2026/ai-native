import { describe, expect, it } from "vitest";
import { buildDrafts, price2026, reminderDraft, sortOverdue, toneOf } from "@/lib/followups/drafts";
import { beliefs, creditNotes, followUpFacts, followUps, officeDrafts } from "@/lib/followups/facts";
import { approvalOrder, invoiceDraftId } from "@/lib/followups/live";
import { demoSummary, mondayPoints } from "@/lib/followups/monday";
import { money } from "@/lib/followups/messages";
import type { OverdueInvoice } from "@/lib/followups/types";
import type { Invoice, LiveEvent, Report } from "@/lib/types";

const invoice = (overrides: Partial<OverdueInvoice>): OverdueInvoice => ({
  number: "FA2026-000001", branch: "Paris", customerId: "CLI-1", nature: "intervention", jobId: null, issuedOn: "2026-10-01", dueOn: "2026-10-31",
  exclVat: 100, inclVat: 120, reminders: 0, chain: null, dispute: null, ...overrides,
});

let n = 0;
const event = (content: Record<string, unknown>): LiveEvent => ({ id: String(++n), at: "2026-12-01T10:00:00Z", author: "Test", ...content }) as LiveEvent;
const report: Report = { transcript: "", machineId: null, outcome: "resolved", durationMin: 45, parts: [], nextStep: null, question: null };
const reportedInvoice = (stopId: string, total: number): Invoice => ({ stopId, lines: [], totalExclVat: total, vat: total * 0.2, totalInclVat: total * 1.2, covered: [], toCheck: [] });

describe("follow-up totals (scripts/audit_levers.py, section D)", () => {
  const { totals } = followUps();

  it("finds €1.94M overdue incl. VAT and €804k never chased", () => {
    expect(totals.overdue).toEqual({ count: 2339, inclVat: 1935921.89 });
    expect(totals.neverChased).toEqual({ count: 978, inclVat: 804454.85 });
  });

  it("splits every overdue invoice between reminders, disputes and chains", () => {
    const credited = new Set(creditNotes().map((c) => c.visit.invoice));
    const creditedAutomatic = sortOverdue(followUpFacts().invoices).automatic.filter((i) => credited.has(i.number)).length;
    expect(totals.reminders.count + creditedAutomatic + totals.disputes.count + totals.chains.count).toBe(totals.overdue.count);
  });

  it("finds 80 contracts worth €106k a year ending within 90 days", () => {
    expect(totals.ending.count).toBe(80);
    expect(Math.round(totals.ending.yearly)).toBe(105970);
  });

  it("finds €185k of finished work never billed in a year", () => {
    expect(Math.round(followUpFacts().neverBilled.total / 1000)).toBe(185);
  });
});

describe("reminders", () => {
  it("never chases a customer with an open dispute, on any invoice", () => {
    const { drafts, setAside } = followUps();
    const disputing = new Set(setAside.disputes.map((d) => d.invoice.customerId));
    expect(disputing.size).toBeGreaterThan(0);
    const remindedCustomers = new Set(followUpFacts().invoices.filter((i) => drafts.some((d) => d.id === `reminder-${i.number}`)).map((i) => i.customerId));
    for (const customer of disputing) expect(remindedCustomers.has(customer), customer ?? "").toBe(false);
  });

  it("holds every invoice of a disputing customer, and leaves chains to a person", () => {
    const { automatic, disputed, chains } = sortOverdue([
      invoice({ number: "A", customerId: "X", dispute: { on: "2026-11-01", french: "Erreur", english: "Mistake" } }),
      invoice({ number: "B", customerId: "X" }),
      invoice({ number: "C", customerId: "Y", chain: "Pausa Café" }),
      invoice({ number: "D", customerId: "Z" }),
    ]);
    expect(disputed.map((i) => i.number)).toEqual(["A", "B"]);
    expect(chains.map((i) => i.number)).toEqual(["C"]);
    expect(automatic.map((i) => i.number)).toEqual(["D"]);
  });

  it("gets firmer with lateness and past reminders", () => {
    expect(toneOf(10, 0)).toBe("gentle");
    expect(toneOf(45, 0)).toBe("firm");
    expect(toneOf(10, 1)).toBe("firm");
    expect(toneOf(10, 2)).toBe("final");
    expect(toneOf(120, 0)).toBe("final");
  });

  it("writes the facts of the invoice in French and in English", () => {
    const draft = reminderDraft(invoice({ number: "FA2026-000042", inclVat: 1026.17, dueOn: "2026-11-21" }), "Le Saigon Bis 8");
    expect(draft.french).toContain("FA2026-000042");
    expect(draft.french).toContain("1 026,17 € TTC");
    expect(draft.french).toContain("21 novembre 2026");
    expect(draft.english).toContain("€1,026.17 incl. VAT");
    expect(draft.title).toBe("Friendly reminder: invoice FA2026-000042");
  });
});

describe("drafts", () => {
  it("renews contracts at 2026 list prices", () => {
    expect(price2026({ plan: "Confort", machines: 3 })).toBe(890 + 3 * 110);
    const renewal = followUps().drafts.find((d) => d.kind === "renewal");
    expect(renewal?.french).toContain("tarif 2026");
  });

  it("sorts the pile by money at stake, invoices chased twice last, with short unique ids", () => {
    const { drafts } = buildDrafts(followUpFacts(), () => "Customer");
    expect(new Set(drafts.map((d) => d.id)).size).toBe(drafts.length);
    for (const d of drafts) expect(d.id.length, d.id).toBeLessThanOrEqual(40);
    const first = drafts.filter((d) => !d.later);
    expect(drafts.slice(0, first.length)).toEqual(first);
    expect(first.map((d) => d.stake)).toEqual([...first.map((d) => d.stake)].sort((a, b) => b - a));
    expect(officeDrafts().length).toBeLessThanOrEqual(150);
  });
});

describe("the demo reaches the office, then the Monday message", () => {
  const stakes = Object.fromEntries(officeDrafts().map((d) => [d.id, { kind: d.kind, stake: d.stake }]));
  const reminder = officeDrafts().find((d) => d.kind === "reminder")!;

  it("counts reported invoices and approvals", () => {
    const events = [
      event({ kind: "reported", stopId: "PLAN-2026-0012", report, invoice: reportedInvoice("PLAN-2026-0012", 176.03) }),
      event({ kind: "draft_reviewed", draftId: invoiceDraftId("PLAN-2026-0012"), action: "approved", text: null }),
      event({ kind: "draft_reviewed", draftId: reminder.id, action: "edited", text: "Bonjour" }),
    ];
    const summary = demoSummary(events, stakes);
    expect(summary.reported).toEqual([{ stopId: "PLAN-2026-0012", exclVat: 176.03, approved: true }]);
    expect(summary.reminders).toEqual({ count: 1, amount: reminder.stake });
  });

  it("numbers approved invoices after the export, branch by branch", () => {
    const branch = (stopId: string) => (stopId.startsWith("L") ? "Lyon" : "Paris");
    const events = [
      event({ kind: "draft_reviewed", draftId: "invoice-L1", action: "approved", text: null }),
      event({ kind: "draft_reviewed", draftId: "invoice-P1", action: "dismissed", text: null }),
      event({ kind: "draft_reviewed", draftId: "invoice-L2", action: "approved", text: null }),
      event({ kind: "draft_reviewed", draftId: "invoice-P2", action: "approved", text: null }),
    ];
    expect([...approvalOrder(events, branch)]).toEqual([["L1", 1], ["L2", 2], ["P2", 1]]);
  });
});

describe("credit notes (scripts/build_followups.py, audit_losses.py section 2)", () => {
  const notes = creditNotes();
  const { drafts, totals } = followUps();

  it("prices every overcharged contract invoice with the engine, to the cent of the script's total", () => {
    expect(followUpFacts().creditNotes.length).toBe(353);
    expect(notes.length).toBe(353);
    // The engine rounds each line to the cent, the script sums floats: same total within one euro.
    expect(Math.abs(totals.creditNotes.exclVat - 50243.7)).toBeLessThan(1);
    expect(totals.creditNotes.disputed).toBe(182);
  });

  it("gives back what was invoiced minus what the rules say was owed, never more than the invoice", () => {
    for (const note of notes) {
      expect(note.creditExclVat).toBeCloseTo(note.visit.invoicedExclVat - note.owedExclVat, 2);
      expect(note.creditExclVat).toBeGreaterThan(0);
      expect(note.creditExclVat).toBeLessThanOrEqual(note.visit.invoicedExclVat);
      expect(note.included.length).toBeGreaterThan(0);
    }
  });

  it("never also sends a reminder for a credit-noted invoice", () => {
    const reminded = new Set(drafts.filter((d) => d.kind === "reminder").map((d) => d.id.replace("reminder-", "")));
    const unpaid = notes.filter((n) => !n.visit.paid);
    expect(unpaid.length).toBeGreaterThan(0);
    for (const note of notes) expect(reminded.has(note.visit.invoice), note.visit.invoice).toBe(false);
  });

  it("writes the letter in French and English with the engine's amount", () => {
    const draft = drafts.find((d) => d.kind === "credit_note" && d.french.includes("Confort"));
    expect(draft).toBeDefined();
    expect(draft?.french).toMatch(/Votre contrat Confort inclut .+\. Par erreur/);
    expect(draft?.french).toContain(`avoir de ${money(draft?.stake ?? 0, "fr")} HT`);
    expect(draft?.english).toContain(`credit note for ${money(draft?.stake ?? 0, "en")} excl. VAT`);
  });
});

describe("large invoices first", () => {
  it("finds the few installation and deposit invoices that hold most of the overdue money", () => {
    const { totals } = followUps();
    // Same figures as scripts/build_followups.py: 66 of 2,012 reminders hold 51% of their money, 29 never chased.
    expect(totals.reminders.count).toBe(2012);
    expect(totals.large).toEqual({ count: 66, inclVat: 878730.49, neverChased: 29 });
  });
});

describe("Monday message", () => {
  const { totals } = followUps();
  const points = mondayPoints(totals, followUpFacts().neverBilled, beliefs());

  it("names how many invoices to chase first, and keeps three points with at most one belief each", () => {
    expect(points).toHaveLength(3);
    expect(points[0]?.decision).toMatch(/^Chase these \d+ installation and deposit invoices first/);
    for (const point of points) expect(point.belief?.exports ?? "").not.toMatch(/undefined|NaN/);
  });

  it("quotes only what an interview really says", () => {
    for (const point of points) if (point.belief) expect(beliefs().some((b) => b.quote === point.belief?.said)).toBe(true);
  });
});
