import type { Metadata } from "next";
import {
  beliefs,
  followUpFacts,
  followUps,
  officeDrafts,
  stopInfos,
} from "@/lib/followups/facts";
import { mondayPoints } from "@/lib/followups/monday";
import type { DraftKind } from "@/lib/followups/types";
import { MondayMessage, type Written } from "./MondayMessage";

export const metadata: Metadata = { title: "Marion's Monday · coldflow.ai" };

const DAY = 24 * 60 * 60 * 1000;
const KINDS: DraftKind[] = [
  "reminder",
  "credit_note",
  "quote",
  "renewal",
  "win_back",
];

export default function MondayPage() {
  const { drafts, totals } = followUps();
  const facts = followUpFacts();
  // Only drafts shown in the office can be approved during the demo.
  const stakes = Object.fromEntries(
    officeDrafts().map((d) => [d.id, { kind: d.kind, stake: d.stake }]),
  );
  const stops = Object.fromEntries(
    Object.entries(stopInfos()).map(([id, s]) => [
      id,
      {
        customerName: s.customerName,
        technician: s.technician,
        branch: s.branch,
      },
    ]),
  );

  /** Every draft the code wrote, by kind: how many, and the money at stake. */
  const written = Object.fromEntries(
    KINDS.map((kind) => {
      const list = drafts.filter((d) => d.kind === kind);
      return [
        kind,
        {
          count: list.length,
          stake: Math.round(list.reduce((sum, d) => sum + d.stake, 0)),
        },
      ];
    }),
  ) as Written;

  /** Renewal proposals go out a month before the anniversary: contracts ending within 30 days of the export are already late. */
  const exported = Date.parse(facts.exportedOn);
  const late = facts.contracts.filter(
    (c) => c.kind === "ending" && Date.parse(c.endsOn) - exported <= 30 * DAY,
  );

  return (
    <MondayMessage
      points={mondayPoints(totals, facts.neverBilled, beliefs())}
      stakes={stakes}
      stops={stops}
      written={written}
      sorted={{
        overdue: totals.overdue.count,
        held: totals.disputes.count + totals.chains.count,
      }}
      lateRenewals={late.length}
    />
  );
}
