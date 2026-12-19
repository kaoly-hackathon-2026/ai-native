import { NOW, TODAY } from "@/lib/clock";
import type { Branch, Priority, Stop } from "@/lib/types";
import { requiredSkill, SLOTS, type PlanningContext } from "./plan";

/** One way to book a breakdown: who, which day, which slot, and how far from the rest of that day. */
export interface BookingOption {
  technicianId: string;
  date: string;
  slot: (typeof SLOTS)[number];
  /** Straight-line km to the technician's nearest other visit that day; null when the day is empty. */
  km: number | null;
}

const kmBetween = (a: { lat: number; lon: number }, b: { lat: number; lon: number }) => {
  const rad = Math.PI / 180;
  const h = Math.sin(((b.lat - a.lat) * rad) / 2) ** 2 + Math.cos(a.lat * rad) * Math.cos(b.lat * rad) * Math.sin(((b.lon - a.lon) * rad) / 2) ** 2;
  return 6371 * 2 * Math.asin(Math.sqrt(h));
};

/** "08:00-10:00" starts at 08:00 Paris time on that date. */
const startsAt = (date: string, slot: string) => new Date(`${date}T${slot.slice(0, 5)}:00+01:00`);

/**
 * The best ways to book a breakdown logged by the phone assistant, best first. Plain rules, no model:
 * a technician of the customer's branch with the right trade, on a free slot that has not started.
 * Urgent ones (P1) may take today; the others start tomorrow, which keeps today's free slots for urgent calls.
 * The earliest day wins, then the technician already working nearest the customer.
 */
export function bookingOptions({
  stops,
  context,
  branch,
  machineType,
  priority,
  at,
  days,
  limit = 3,
}: {
  stops: readonly Stop[];
  context: PlanningContext;
  branch: Branch;
  machineType: string | null;
  priority: Priority;
  at: { lat: number; lon: number };
  days: readonly string[];
  limit?: number;
}): BookingOption[] {
  const skill = machineType ? requiredSkill(machineType) : null;
  const technicians = Object.values(context.technicians).filter((t) => t.branch === branch && (!skill || t.skill === skill));
  const firstDay = priority === "P1" ? TODAY : days.find((d) => d > TODAY);
  const options: BookingOption[] = [];
  for (const date of days.filter((d) => firstDay && d >= firstDay)) {
    const ofDay: BookingOption[] = [];
    for (const technician of technicians) {
      const day = stops.filter((s) => s.technicianId === technician.id && s.date === date);
      const taken = new Set(day.map((s) => s.slot));
      const slot = SLOTS.find((slot) => !taken.has(slot) && startsAt(date, slot) > NOW);
      if (!slot) continue;
      const distances = day.flatMap((s) => {
        const c = context.customers[s.customerId];
        return c ? [kmBetween(c, at)] : [];
      });
      ofDay.push({ technicianId: technician.id, date, slot, km: distances.length ? Math.round(Math.min(...distances)) : null });
    }
    // Already nearby first; a technician with an empty day comes after those already in the area.
    ofDay.sort((a, b) => (a.km ?? Infinity) - (b.km ?? Infinity) || a.slot.localeCompare(b.slot));
    options.push(...ofDay);
    if (options.length >= limit) break;
  }
  return options.slice(0, limit);
}
