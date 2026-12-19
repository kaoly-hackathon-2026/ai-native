import type { Metadata } from "next";
import { beliefs, followUpFacts, followUps, officeDrafts, stopInfos } from "@/lib/followups/facts";
import { mondayPoints } from "@/lib/followups/monday";
import { MondayMessage } from "./MondayMessage";

export const metadata: Metadata = { title: "Marion's Monday message · coldflow.ai" };

export default function MondayPage() {
  const { totals } = followUps();
  // Only drafts shown in the office can be approved during the demo.
  const stakes = Object.fromEntries(officeDrafts().map((d) => [d.id, { kind: d.kind, stake: d.stake }]));
  const stops = Object.fromEntries(Object.entries(stopInfos()).map(([id, s]) => [id, { customerName: s.customerName, technician: s.technician, branch: s.branch }]));
  return <MondayMessage points={mondayPoints(totals, followUpFacts().neverBilled, beliefs())} stakes={stakes} stops={stops} />;
}
