import type { Branch, LiveEvent, Priority, Stop, Technician } from "@/lib/types";

/** The four slots of a day, in order. A technician never has two visits in the same slot. */
export const SLOTS = ["08:00-10:00", "10:00-12:00", "13:30-15:30", "15:30-17:30"] as const;

/** A technician does at most one visit per slot. */
export const MAX_PER_DAY = SLOTS.length;

/** What the planning functions need to know besides the stops. Plain data, so the same code runs on the server and in the browser. */
export interface PlanningContext {
  customers: Record<string, { name: string; postcode: string; city: string; lat: number; lon: number }>;
  machines: Record<string, { type: string }>;
  technicians: Record<string, Pick<Technician, "id" | "firstName" | "lastName" | "branch" | "skill">>;
  /** Units in each branch's warehouse, for the parts that visits are waiting for. */
  warehouse: Record<string, { Paris: number; Lyon: number }>;
  /** Units each van holds above its kit target, by part then technician, for the parts that visits are waiting for. */
  vanSpare: Record<string, Record<string, number>>;
  partNames: Record<string, string>;
}

/** Cooking equipment needs a kitchen technician; everything cold needs a refrigeration technician. */
const KITCHEN_EQUIPMENT = new Set(["Hood dishwasher", "Combi oven", "Extraction hood", "Range cooker"]);

export const requiredSkill = (machineType: string): Technician["skill"] => (KITCHEN_EQUIPMENT.has(machineType) ? "kitchen" : "refrigeration");

export const WAREHOUSE: Record<Branch, string> = { Paris: "Gennevilliers", Lyon: "Vénissieux" };

export const technicianName = (context: PlanningContext, id: string) => {
  const technician = context.technicians[id];
  return technician ? `${technician.firstName} ${technician.lastName.charAt(0)}.` : id;
};

const PRIORITY_ORDER: Record<Priority, number> = { P1: 0, P2: 1, P3: 2 };
export const byPriority = (a: Stop, b: Stop) => PRIORITY_ORDER[a.priority] - PRIORITY_ORDER[b.priority] || a.date.localeCompare(b.date);

/** The slot a visit gets when it joins a technician's day, or null if the day cannot take it.
 *  It keeps its own slot when free, else the first free one. An urgent visit is never pushed later in the same day. */
export function placeSlot(taken: ReadonlySet<string>, stop: Pick<Stop, "slot" | "priority" | "date">, toDate: string): string | null {
  const wanted = SLOTS.indexOf(stop.slot as (typeof SLOTS)[number]);
  const sameDay = toDate === stop.date;
  const free = SLOTS.filter((slot, index) => !taken.has(slot) && !(stop.priority === "P1" && sameDay && index > wanted));
  return free.includes(stop.slot as (typeof SLOTS)[number]) ? stop.slot : (free[0] ?? null);
}

/** The id of the visit booked for a breakdown the phone assistant logged. */
export const bookedStopId = (loggedId: string) => `call-${loggedId}`;

/** The schedule as it stands once the live events are applied: groups accepted, returns scheduled, breakdowns booked. */
export function applyEvents(stops: readonly Stop[], events: readonly LiveEvent[]): Stop[] {
  const result = new Map(stops.map((stop) => [stop.id, { ...stop }]));
  const takenBy = (date: string, technicianId: string, except: string) =>
    new Set([...result.values()].filter((s) => s.date === date && s.technicianId === technicianId && s.id !== except).map((s) => s.slot));

  for (const event of events) {
    if (event.kind === "return_scheduled") {
      const stop = result.get(event.stopId);
      if (stop?.status === "waiting_for_part") stop.status = "scheduled";
    } else if (event.kind === "breakdown_scheduled") {
      const id = bookedStopId(event.loggedId);
      // Booked once only, and never on a slot that is no longer free.
      if (result.has(id) || takenBy(event.date, event.technicianId, id).has(event.slot)) continue;
      const logged = events.find((e) => e.kind === "breakdown_logged" && e.id === event.loggedId);
      result.set(id, {
        id,
        date: event.date,
        slot: event.slot,
        branch: event.branch,
        customerId: event.customerId,
        machineId: event.machineId ?? "",
        type: "breakdown",
        priority: event.priority,
        technicianId: event.technicianId,
        status: "scheduled",
        expectedPart: null,
        originId: null,
        frenchNote: logged?.kind === "breakdown_logged" ? logged.symptom : "",
      });
    } else if (event.kind === "stops_grouped") {
      for (const id of event.stopIds) {
        const stop = result.get(id);
        if (!stop || (stop.date === event.date && stop.technicianId === event.technicianId)) continue;
        const slot = placeSlot(takenBy(event.date, event.technicianId, id), stop, event.date);
        if (slot) Object.assign(stop, { date: event.date, technicianId: event.technicianId, slot });
      }
    }
  }
  return [...result.values()];
}

/** Visits a technician has reported on their phone: they are over. */
export const reportedStopIds = (events: readonly LiveEvent[]) => new Set(events.flatMap((e) => (e.kind === "reported" ? [e.stopId] : [])));
