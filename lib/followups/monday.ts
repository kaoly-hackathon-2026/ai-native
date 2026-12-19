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
}

const euro = (amount: number) => money(amount, "en");
const n = (count: number) => count.toLocaleString("en-GB");

/** Three amounts, three decisions. Every number comes from the exports through the code. */
export function mondayPoints(totals: FollowUpTotals, neverBilled: FollowUpFacts["neverBilled"]): MondayPoint[] {
  return [
    {
      id: "collect",
      amount: euro(Math.round(totals.neverChased.inclVat)),
      headline: "incl. VAT is overdue and nobody has chased it.",
      decision: `Approve the reminders: ${n(totals.reminders.count)} are written, firmer as invoices get older. Disputes and chains stay with a person.`,
      calculation: [
        `${n(totals.overdue.count)} invoices were unpaid after their due date on 1 December 2026: ${euro(totals.overdue.inclVat)} incl. VAT.`,
        `${n(totals.neverChased.count)} of them have no reminder recorded in Sage or EBP: ${euro(totals.neverChased.inclVat)}.`,
        `Never chased automatically: ${n(totals.disputes.count)} invoices of customers disputing a bill (${euro(totals.disputes.inclVat)}) and ${n(totals.chains.count)} invoices of chains (${euro(totals.chains.inclVat)}).`,
        "This is cash, not profit: it brings the money in sooner.",
      ],
      source: "Sage and EBP invoice exports, accounts mailbox",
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
