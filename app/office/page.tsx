import type { Metadata } from "next";
import { followUpFacts, followUps, officeDrafts, stopInfos } from "@/lib/followups/facts";
import { OfficePile } from "./OfficePile";

export const metadata: Metadata = { title: "Office · coldflow.ai" };

export default function OfficePage() {
  const { drafts, setAside, totals } = followUps();
  const counts = { reminder: totals.reminders.count, credit_note: totals.creditNotes.count, quote: totals.quotes.count, renewal: totals.ending.count, win_back: totals.lapsed.count, all: drafts.length };
  return (
    <OfficePile
      drafts={officeDrafts()}
      counts={counts}
      setAside={setAside}
      totals={totals}
      stops={stopInfos()}
      lastInvoiceNumber={followUpFacts().lastInvoiceNumber}
    />
  );
}
