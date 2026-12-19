import type { LiveEvent } from "@/lib/types";
import { invoiceDraftId, isApproval, reportedOf, reviewsOf } from "./live";
import { dayText, money } from "./messages";
import type { DraftKind, FollowUpFacts, FollowUpTotals } from "./types";

export interface MondayPoint {
  id: "collect" | "renew" | "bill";
  amount: string;
  headline: string;
  decision: string;
  /** The calculation, one tap away: each line can be checked against the exports. */
  calculation: string[];
  source: string;
  /** What the company believes, against its own exports: at most one line. */
  belief: { who: string; said: string; exports: string } | null;
}

/** One line of app-data/beliefs.json, built by scripts/audit_beliefs.py: facts only. */
export interface Belief {
  id: string;
  who: string;
  source: string;
  quote: string;
  holds: boolean;
  [figure: string]: string | number | boolean;
}

const euro = (amount: number) => money(amount, "en");
const n = (count: number) => count.toLocaleString("en-GB");

/** Three amounts, three decisions. Every number comes from the exports through the code. */
export function mondayPoints(totals: FollowUpTotals, neverBilled: FollowUpFacts["neverBilled"], beliefs: Belief[] = []): MondayPoint[] {
  const said = (id: string, who: string, exports: (b: Belief) => string) => {
    const belief = beliefs.find((b) => b.id === id && !b.holds);
    return belief ? { who, said: belief.quote, exports: exports(belief) } : null;
  };
  const otherReminders = totals.reminders.count - totals.large.count;
  return [
    {
      id: "collect",
      amount: euro(Math.round(totals.neverChased.inclVat)),
      headline: "incl. VAT is overdue and nobody has chased it.",
      decision: `Chase these ${n(totals.large.count)} installation and deposit invoices first: ${euro(Math.round(totals.large.inclVat))}, ${Math.round((totals.large.inclVat / totals.reminders.inclVat) * 100)}% of what the reminders cover. Then approve the other ${n(otherReminders)} reminders.`,
      calculation: [
        `${n(totals.overdue.count)} invoices were unpaid after their due date on 1 December 2026: ${euro(totals.overdue.inclVat)} incl. VAT.`,
        `${n(totals.neverChased.count)} of them have no reminder recorded in Sage or EBP: ${euro(totals.neverChased.inclVat)}.`,
        `Never chased automatically: ${n(totals.disputes.count)} invoices of customers disputing a bill (${euro(totals.disputes.inclVat)}) and ${n(totals.chains.count)} invoices of chains (${euro(totals.chains.inclVat)}).`,
        `${n(totals.large.count)} of the invoices to chase are installations and deposits: ${euro(totals.large.inclVat)}. ${n(totals.large.neverChased)} of them never got a reminder.`,
        "This is cash, not profit: it brings the money in sooner.",
      ],
      source: "Sage and EBP invoice exports, accounts mailbox",
      belief: said("large_first", "Your collections officer", (b) => `${b.largeNeverChasedPercent}% of the ${n(Number(b.largeCount))} overdue invoices above €5,000 have no reminder, as many as below €300.`),
    },
    {
      id: "renew",
      amount: euro(Math.round(totals.ending.yearly)),
      headline: "a year of contracts end within 90 days unless the customer signs.",
      decision: `Send the ${n(totals.ending.count)} renewal proposals at 2026 prices. Then win back the ${n(totals.lapsed.count)} customers whose contract lapsed but who still call us.`,
      calculation: [
        "Contracts signed since 2023 renew only if the customer signs the proposal, sent at least a month before.",
        `${n(totals.ending.count)} reach their anniversary between 1 December 2026 and 1 March 2027: ${euro(totals.ending.yearly)} a year at today's prices.`,
        `${n(totals.lapsed.count)} contracts lapsed unsigned, and we serviced those customers in the last six months anyway: ${euro(totals.lapsed.yearly)} a year.`,
      ],
      source: "Maintenance contracts file, 2026 contract terms",
      belief: said("contract_fees", "Your Lyon dispatcher", (b) => `${n(Number(b.lyonInvoices))} Lyon invoices charged contract customers for what the contract includes, and not one credit note was issued. ${n(totals.creditNotes.count)} are drafted in the office.`),
    },
    {
      id: "bill",
      amount: euro(Math.round(neverBilled.total)),
      headline: "of finished work was never billed in a year.",
      decision: "Move Lyon's 18 vans off paper in January: each report becomes an invoice the same day.",
      calculation: [
        `Billable visits with no invoice six weeks later, ${dayText(neverBilled.from)} to ${dayText(neverBilled.to)}: Lyon ${euro(neverBilled.lyon)}, Paris ${euro(neverBilled.paris)}.`,
        `Parts written in the report but missing from the invoice: ${euro(neverBilled.forgottenParts)}.`,
        "Each visit priced with the 2026 rate card and contract terms. Brévane's rule: a report not invoiced after six weeks never is.",
      ],
      source: "Visit reports, invoice exports, scripts/audit_levers.py",
      belief: said("bill_everything", "You", (b) => `${n(Number(b.visits))} billable visits had no invoice six weeks later, in one year.`),
    },
  ];
}

/** What happened in this demo space, for the first lines of the message. */
export function demoSummary(events: LiveEvent[], stakes: Record<string, { kind: DraftKind; stake: number }>) {
  const reviews = reviewsOf(events);
  const reported = reportedOf(events);
  const approved = [...reviews.values()].flatMap((r) => {
    const draft = stakes[r.draftId];
    return isApproval(r) && draft ? [draft] : [];
  });
  const ofKind = (...kinds: DraftKind[]) => {
    const list = approved.filter((draft) => kinds.includes(draft.kind));
    return { count: list.length, amount: Math.round(list.reduce((total, draft) => total + draft.stake, 0) * 100) / 100 };
  };
  return {
    reported: reported.map((r) => ({ stopId: r.stopId, exclVat: r.invoice.totalExclVat, approved: isApproval(reviews.get(invoiceDraftId(r.stopId))) })),
    reminders: ofKind("reminder"),
    contracts: ofKind("renewal", "win_back"),
    quotes: ofKind("quote"),
  };
}
