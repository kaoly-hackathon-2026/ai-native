import type { LiveEvent } from "./types";

/** The events a technician's day leaves: reports and answers on their stops, and the stops grouped for them. Calls and office drafts stay. */
export const dayOfTechnician =
  (technicianId: string, stopIds: ReadonlySet<string>) =>
  (event: LiveEvent): boolean => {
    if (event.kind === "stops_grouped") return event.technicianId === technicianId;
    return "stopId" in event && stopIds.has(event.stopId);
  };
