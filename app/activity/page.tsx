import type { Metadata } from "next";
import { ActivityView } from "@/components/activity/ActivityView";
import { allParts, allStops } from "@/lib/data";
import { planningContext } from "@/lib/planning/group";
import { TODAY } from "@/lib/clock";
import { allTripChecks } from "@/lib/trips/checks";

export const metadata: Metadata = { title: "Activity · coldflow.ai" };

export default function ActivityPage() {
  const stops = allStops();
  const context = planningContext(stops);
  // Every part, so that a request logged by the assistant can show where its parts are.
  for (const part of allParts()) {
    context.partNames[part.ref] = part.name;
    context.warehouse[part.ref] = { Paris: part.stockParis, Lyon: part.stockLyon };
  }
  const mayBeDone = Object.fromEntries(allTripChecks().map((c) => [c.stopId, { date: c.earlierDate, invoiced: c.invoiceNumber !== null, technicianId: c.earlierTechnicianId }]));
  return <ActivityView stops={stops} context={context} today={TODAY} mayBeDone={mayBeDone} />;
}
