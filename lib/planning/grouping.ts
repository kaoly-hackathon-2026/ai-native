import { byPriority, MAX_PER_DAY, placeSlot, requiredSkill, technicianName, type PlanningContext } from "./plan";
import type { Stop } from "@/lib/types";

export interface GroupMove {
  stopId: string;
  fromDate: string;
  fromTechnicianId: string;
  fromSlot: string;
  toSlot: string;
}

/** A suggestion: one technician takes every visit of one area on one day. */
export interface StopGroup {
  id: string;
  branch: Stop["branch"];
  postcode: string;
  city: string;
  date: string;
  technicianId: string;
  /** Visits already there first, then the ones that join. This is what the accepted event carries. */
  stopIds: string[];
  moves: GroupMove[];
  /** Separate trips to this area that disappear. */
  tripsAvoided: number;
  /** One sentence, with the facts. */
  reason: string;
}

type Day = string; // "technicianId|date"
const dayKey = (technicianId: string, date: string): Day => `${technicianId}|${date}`;

/**
 * Same area on different days or with different technicians: suggests one trip instead of several.
 *
 * "Same area" is the same postcode in the same branch. A visit can join a technician's day only if
 * - it is scheduled with its part in hand (not in progress, not waiting for a part);
 * - the technician has the skill for the machine;
 * - the day keeps at most four visits, each in a free slot;
 * - it is not an urgent (P1) visit pushed to a later day or a later slot.
 * Suggestions never overlap: a visit appears in at most one of them.
 */
export function findGroups(stops: readonly Stop[], context: PlanningContext): StopGroup[] {
  const current = new Map(stops.map((stop) => [stop.id, { ...stop }]));
  const areaOf = (stop: Stop) => `${stop.branch}|${context.customers[stop.customerId]?.postcode ?? ""}`;
  const groups: StopGroup[] = [];
  const used = new Set<string>();

  const occupancy = () => {
    const days = new Map<Day, Stop[]>();
    for (const stop of current.values()) days.set(dayKey(stop.technicianId, stop.date), [...(days.get(dayKey(stop.technicianId, stop.date)) ?? []), stop]);
    return days;
  };

  for (;;) {
    const days = occupancy();
    const areas = Map.groupBy([...current.values()].filter((s) => context.customers[s.customerId]), areaOf);
    let best: (Omit<StopGroup, "id" | "reason" | "stopIds"> & { stayers: Stop[]; joiners: Stop[]; score: [number, number, number] }) | null = null;

    for (const [, inArea] of areas) {
      const anchors = new Map<Day, Stop[]>();
      for (const stop of inArea) if (!used.has(stop.id) && stop.status !== "waiting_for_part") anchors.set(dayKey(stop.technicianId, stop.date), [...(anchors.get(dayKey(stop.technicianId, stop.date)) ?? []), stop]);

      for (const [key, stayers] of anchors) {
        const [technicianId, date] = key.split("|") as [string, string];
        const technician = context.technicians[technicianId];
        if (!technician) continue;
        const taken = new Set((days.get(key) ?? []).map((s) => s.slot));
        let load = (days.get(key) ?? []).length;
        const joiners: Stop[] = [];
        const moves: GroupMove[] = [];
        const candidates = inArea
          .filter((s) => s.status === "scheduled" && !used.has(s.id) && dayKey(s.technicianId, s.date) !== key)
          .sort(byPriority);
        for (const stop of candidates) {
          if (load >= MAX_PER_DAY) break;
          if (stop.priority === "P1" && date > stop.date) continue;
          if (requiredSkill(context.machines[stop.machineId]?.type ?? "") !== technician.skill) continue;
          const slot = placeSlot(taken, stop, date);
          if (!slot) continue;
          taken.add(slot);
          load += 1;
          joiners.push(stop);
          moves.push({ stopId: stop.id, fromDate: stop.date, fromTechnicianId: stop.technicianId, fromSlot: stop.slot, toSlot: slot });
        }
        if (joiners.length === 0) continue;

        // A trip disappears when the area has no visit left on that technician's day.
        const leaving = Map.groupBy(joiners, (s) => dayKey(s.technicianId, s.date));
        let tripsAvoided = 0;
        for (const [from, gone] of leaving) {
          const remaining = inArea.filter((s) => dayKey(s.technicianId, s.date) === from && !gone.includes(s));
          if (remaining.length === 0) tripsAvoided += 1;
        }
        if (tripsAvoided === 0) continue;

        const first = stayers[0]!;
        const score: [number, number, number] = [tripsAvoided, joiners.length, -first.id.localeCompare(joiners[0]!.id)];
        const better = !best || score[0] > best.score[0] || (score[0] === best.score[0] && (score[1] > best.score[1] || (score[1] === best.score[1] && key < `${best.technicianId}|${best.date}`)));
        if (better) {
          const customer = context.customers[first.customerId]!;
          best = { branch: first.branch, postcode: customer.postcode, city: customer.city, date, technicianId, moves, tripsAvoided, stayers, joiners, score };
        }
      }
    }

    if (!best) break;
    const { stayers, joiners, moves, ...rest } = best;
    const group: StopGroup = { ...rest, id: `GRP-${rest.date}-${rest.technicianId}-${rest.postcode}`, stopIds: [...stayers, ...joiners].map((s) => s.id), moves, reason: "" };
    group.reason = explain(group, joiners, context);
    groups.push(group);
    for (const stop of [...stayers, ...joiners]) used.add(stop.id);
    for (const move of moves) Object.assign(current.get(move.stopId)!, { date: group.date, technicianId: group.technicianId, slot: move.toSlot });
  }
  return groups.sort((a, b) => b.tripsAvoided - a.tripsAvoided || a.date.localeCompare(b.date) || a.id.localeCompare(b.id));
}

const weekday = (date: string) => new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(new Date(date));

const list = (items: string[]) => (items.length < 2 ? items.join("") : `${items.slice(0, -1).join(", ")} and ${items.at(-1)}`);

function explain(group: Omit<StopGroup, "reason">, joiners: Stop[], context: PlanningContext): string {
  const days = list([...new Set(joiners.map((s) => s.date))].sort().map(weekday));
  const visits = joiners.length === 1 ? "1 visit" : `${joiners.length} visits`;
  const trips = group.tripsAvoided === 1 ? "1 trip" : `${group.tripsAvoided} trips`;
  return `${technicianName(context, group.technicianId)} is in ${group.city} on ${weekday(group.date)}: taking ${visits} from ${days} saves ${trips}.`;
}
