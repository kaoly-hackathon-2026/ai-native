import { TODAY } from "@/lib/clock";
import { PLAN_PRICE } from "@/lib/engine/rules";
import type { CreditNote } from "./credit";
import { creditNoteText, dayText, money, quoteText, reminderText, renewalText, winBackText } from "./messages";
import type { ContractFollowUp, Draft, FollowUpFacts, FollowUpTotals, OverdueInvoice, SetAside, Tone } from "./types";

const DAY_MS = 86_400_000;
export const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / DAY_MS);

/** Tone follows lateness and the reminders already sent: a first reminder is a courtesy, the third is not. */
export function toneOf(daysLate: number, reminders: number): Tone {
  if (reminders >= 2 || daysLate > 90) return "final";
  if (reminders === 1 || daysLate > 30) return "firm";
  return "gentle";
}

const TONE_TITLE: Record<Tone, string> = { gentle: "Friendly reminder", firm: "Firm reminder", final: "Last reminder" };

/** List price of a plan in the 2026 contract terms: base plus one amount per machine. */
export const price2026 = (contract: Pick<ContractFollowUp, "plan" | "machines">) => PLAN_PRICE[contract.plan].base + PLAN_PRICE[contract.plan].perMachine * contract.machines;

const sum = (values: number[]) => Math.round(values.reduce((a, b) => a + b, 0) * 100) / 100;
const invoiceTotal = (list: OverdueInvoice[]) => ({ count: list.length, inclVat: sum(list.map((i) => i.inclVat)) });
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

/**
 * Splits overdue invoices between automatic reminders and the ones a person handles.
 * A customer with an open dispute gets no reminder at all, on any invoice. Chains go through a person too.
 */
export function sortOverdue(invoices: OverdueInvoice[]) {
  const disputing = new Set(invoices.filter((i) => i.dispute && i.customerId).map((i) => i.customerId));
  const held = (i: OverdueInvoice) => !!i.dispute || (i.customerId !== null && disputing.has(i.customerId));
  return {
    automatic: invoices.filter((i) => !held(i) && !i.chain),
    disputed: invoices.filter(held),
    chains: invoices.filter((i) => !held(i) && i.chain),
  };
}

export function reminderDraft(invoice: OverdueInvoice, customerName: string): Draft {
  const daysLate = daysBetween(invoice.dueOn, TODAY);
  const tone = toneOf(daysLate, invoice.reminders);
  const sent = invoice.reminders === 0 ? "no reminder sent yet" : `${plural(invoice.reminders, "reminder")} already sent`;
  return {
    id: `reminder-${invoice.number}`,
    kind: "reminder",
    branch: invoice.branch,
    customerName,
    stake: invoice.inclVat,
    stakeLabel: `${money(invoice.inclVat, "en")} incl. VAT`,
    later: invoice.reminders >= 2,
    title: `${TONE_TITLE[tone]}: invoice ${invoice.number}`,
    why: `${plural(daysLate, "day")} late, ${sent}. Due on ${dayText(invoice.dueOn)}.${invoice.reminders >= 2 ? " A phone call may work better than another email." : ""}`,
    ...reminderText(invoice, tone, daysLate),
  };
}

/** Every draft the exports justify, most money at stake first, invoices already chased twice last. */
export function creditNoteDraft(note: CreditNote, customerName: string): Draft {
  const { visit } = note;
  return {
    id: `credit-${visit.invoice}`,
    kind: "credit_note",
    branch: visit.branch,
    customerName,
    stake: note.creditExclVat,
    stakeLabel: `${money(note.creditExclVat, "en")} excl. VAT to give back`,
    later: false,
    title: `Credit note: invoice ${visit.invoice}`,
    why: `${note.plan} contract. Invoiced ${money(visit.invoicedExclVat, "en")} excl. VAT, owed under the contract ${money(note.owedExclVat, "en")}.${visit.dispute ? ` The customer complained on ${dayText(visit.dispute.on)}.` : ""}${visit.paid ? "" : " Unpaid: no reminder goes out on it."}`,
    ...creditNoteText({ invoice: visit.invoice, plan: note.plan, visitDate: visit.date, paid: visit.paid, invoicedExclVat: visit.invoicedExclVat, creditExclVat: note.creditExclVat, included: note.included }),
  };
}

/** Overdue installation and deposit invoices: a few of them hold most of the money. */
export const isLarge = (invoice: OverdueInvoice) => invoice.nature === "installation" || invoice.nature === "acompte";

export function buildDrafts(
  facts: FollowUpFacts,
  nameOf: (customerId: string | null) => string,
  creditNotes: CreditNote[] = [],
): { drafts: Draft[]; setAside: SetAside; totals: FollowUpTotals } {
  const credited = new Set(creditNotes.map((note) => note.visit.invoice));
  const { automatic: chaseable, disputed, chains } = sortOverdue(facts.invoices);
  // An invoice that gets a credit note is not chased: the customer is owed money on it first.
  const automatic = chaseable.filter((invoice) => !credited.has(invoice.number));
  const drafts: Draft[] = automatic.map((invoice) => reminderDraft(invoice, nameOf(invoice.customerId)));
  for (const note of creditNotes) drafts.push(creditNoteDraft(note, nameOf(note.visit.customerId)));

  for (const quote of facts.quotes) {
    drafts.push({
      id: `quote-${quote.id}`,
      kind: "quote",
      branch: quote.branch,
      customerName: nameOf(quote.customerId),
      stake: quote.exclVat,
      stakeLabel: `${money(quote.exclVat, "en")} excl. VAT`,
      later: false,
      title: `Unanswered quote ${quote.id}`,
      why: `Sent on ${dayText(quote.sentOn)}, ${plural(daysBetween(quote.sentOn, TODAY), "day")} without an answer.${quote.jobId ? " Born from a technician's visit." : ""}`,
      ...quoteText(quote),
    });
  }

  for (const contract of facts.contracts) {
    const price = price2026(contract);
    const ending = contract.kind === "ending";
    drafts.push({
      id: `${ending ? "renewal" : "winback"}-${contract.id}`,
      kind: ending ? "renewal" : "win_back",
      branch: contract.branch,
      customerName: nameOf(contract.customerId),
      stake: price,
      stakeLabel: `${money(price, "en")} a year`,
      later: false,
      title: ending ? `Renewal: ${contract.plan} contract ${contract.id}` : `Win back: ${contract.plan} contract ${contract.id}`,
      why: ending
        ? `Ends on ${dayText(contract.endsOn)} unless the customer signs. Price today ${money(contract.yearlyPrice, "en")} a year, 2026 list price ${money(price, "en")}.`
        : `Ended unsigned on ${dayText(contract.endsOn)}, still a customer: ${plural(contract.visitsSince, "visit")} since, ${money(contract.billedSince, "en")} billed.`,
      ...(ending ? renewalText(contract, price) : winBackText(contract, price)),
    });
  }
  drafts.sort((a, b) => Number(a.later) - Number(b.later) || b.stake - a.stake || a.id.localeCompare(b.id));

  const byCustomer = Map.groupBy(disputed, (i) => i.customerId ?? i.number);
  const setAside: SetAside = {
    disputes: disputed
      .filter((i) => i.dispute)
      .map((invoice) => {
        const all = byCustomer.get(invoice.customerId ?? invoice.number) ?? [];
        return { invoice, customerName: nameOf(invoice.customerId), heldInvoices: all.length, heldInclVat: sum(all.map((i) => i.inclVat)) };
      })
      .sort((a, b) => b.invoice.inclVat - a.invoice.inclVat),
    chains: [...Map.groupBy(chains, (i) => i.chain as string)]
      .map(([name, list]) => ({ name, invoices: list.length, inclVat: sum(list.map((i) => i.inclVat)) }))
      .sort((a, b) => b.inclVat - a.inclVat),
  };

  const neverChased = facts.invoices.filter((i) => i.reminders === 0);
  const ending = facts.contracts.filter((c) => c.kind === "ending");
  const lapsed = facts.contracts.filter((c) => c.kind === "lapsed");
  const totals: FollowUpTotals = {
    overdue: invoiceTotal(facts.invoices),
    neverChased: invoiceTotal(neverChased),
    reminders: invoiceTotal(automatic),
    disputes: invoiceTotal(disputed),
    chains: invoiceTotal(chains),
    quotes: { count: facts.quotes.length, exclVat: sum(facts.quotes.map((q) => q.exclVat)) },
    large: { ...invoiceTotal(automatic.filter(isLarge)), neverChased: automatic.filter((i) => isLarge(i) && i.reminders === 0).length },
    creditNotes: { count: creditNotes.length, exclVat: sum(creditNotes.map((c) => c.creditExclVat)), disputed: creditNotes.filter((c) => c.visit.dispute).length },
    ending: { count: ending.length, yearly: sum(ending.map((c) => c.yearlyPrice)) },
    lapsed: { count: lapsed.length, yearly: sum(lapsed.map((c) => c.yearlyPrice)) },
  };
  return { drafts, setAside, totals };
}
