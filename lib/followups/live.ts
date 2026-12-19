import type { Branch, LiveEvent } from "@/lib/types";

export type Review = Extract<LiveEvent, { kind: "draft_reviewed" }>;
export type Reported = Extract<LiveEvent, { kind: "reported" }>;

/** The draft of an invoice reported in the field. */
export const invoiceDraftId = (stopId: string) => `invoice-${stopId}`;

/** The latest review of each draft. */
export function reviewsOf(events: LiveEvent[]): Map<string, Review> {
  return new Map(events.filter((e): e is Review => e.kind === "draft_reviewed").map((e) => [e.draftId, e]));
}

/** The latest report of each stop, most recent first. */
export function reportedOf(events: LiveEvent[]): Reported[] {
  const latest = new Map(events.filter((e): e is Reported => e.kind === "reported").map((e) => [e.stopId, e]));
  return [...latest.values()].reverse();
}

export const isApproval = (review: Review | undefined) => review?.action === "approved" || review?.action === "edited";

/**
 * Invoice numbers, in the order invoices were approved, branch by branch, continuing each export's numbering.
 * Returns how far after the export's last number each approved invoice comes (1 for the first).
 */
export function approvalOrder(events: LiveEvent[], branchOf: (stopId: string) => Branch | null): Map<string, number> {
  const reviews = reviewsOf(events);
  const counters: Record<Branch, number> = { Paris: 0, Lyon: 0 };
  const order = new Map<string, number>();
  const seen = new Set<string>();
  for (const event of events) {
    if (event.kind !== "draft_reviewed" || !event.draftId.startsWith("invoice-") || seen.has(event.draftId)) continue;
    const stopId = event.draftId.slice("invoice-".length);
    const branch = branchOf(stopId);
    if (!branch || !isApproval(reviews.get(event.draftId))) continue;
    seen.add(event.draftId);
    order.set(stopId, ++counters[branch]);
  }
  return order;
}
