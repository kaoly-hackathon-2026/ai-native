import "server-only";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { allStops, getCustomer, getTechnician } from "@/lib/data";
import type { Branch } from "@/lib/types";
import { buildDrafts } from "./drafts";
import type { FollowUpFacts } from "./types";

let facts: FollowUpFacts | undefined;
let built: ReturnType<typeof buildDrafts> | undefined;

/** Read once per server: built by scripts/build_followups.py. */
export const followUpFacts = () => (facts ??= JSON.parse(readFileSync(join(process.cwd(), "app-data", "followups.json"), "utf8")) as FollowUpFacts);

const nameOf = (customerId: string | null) => (customerId && getCustomer(customerId)?.name) || "Customer not found in the CRM";

/** Every draft, the invoices set aside and the totals, built once per server. */
export const followUps = () => (built ??= buildDrafts(followUpFacts(), nameOf));

/** Drafts shown in the office per kind: the ones with the most money at stake. */
export const SHOWN_PER_KIND = 30;

/** The office pile: the top of each kind, merged, most money first. */
export function officeDrafts() {
  const { drafts } = followUps();
  const counts = new Map<string, number>();
  return drafts.filter((draft) => {
    const n = (counts.get(draft.kind) ?? 0) + 1;
    counts.set(draft.kind, n);
    return n <= SHOWN_PER_KIND;
  });
}

/** What the office needs to show an invoice reported during the demo, without reading the history in the browser. */
export interface StopInfo {
  branch: Branch;
  customerId: string;
  customerName: string;
  technician: string;
  date: string;
}

export function stopInfos(): Record<string, StopInfo> {
  return Object.fromEntries(
    allStops().map((stop) => {
      const technician = getTechnician(stop.technicianId);
      return [
        stop.id,
        {
          branch: stop.branch,
          customerId: stop.customerId,
          customerName: nameOf(stop.customerId),
          technician: technician ? `${technician.firstName} ${technician.lastName}` : "A technician",
          date: stop.date,
        },
      ];
    }),
  );
}
