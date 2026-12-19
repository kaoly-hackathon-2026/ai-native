import type { Metadata } from "next";
import { followUpFacts, followUps, officeDrafts, stopInfos } from "@/lib/followups/facts";
import type { DraftKind } from "@/lib/followups/types";
import { OfficePile, type Desk, type Written } from "./OfficePile";

export const metadata: Metadata = { title: "The office · coldflow.ai" };

const KINDS: DraftKind[] = ["reminder", "credit_note", "quote", "renewal", "win_back"];

export default async function OfficePage({ searchParams }: { searchParams: Promise<{ desk?: string }> }) {
  const { desk } = await searchParams;
  const { drafts, setAside } = followUps();
  /** Every draft the code wrote, by kind, even those not shown in the pile: how many, and the money at stake. */
  const written = Object.fromEntries(
    KINDS.map((kind) => {
      const list = drafts.filter((d) => d.kind === kind);
      return [kind, { count: list.length, stake: Math.round(list.reduce((sum, d) => sum + d.stake, 0)) }];
    }),
  ) as Written;
  return (
    <OfficePile
      desk={(desk === "sales" ? "sales" : "finance") satisfies Desk}
      drafts={officeDrafts()}
      written={written}
      setAside={setAside}
      stops={stopInfos()}
      lastInvoiceNumber={followUpFacts().lastInvoiceNumber}
    />
  );
}
