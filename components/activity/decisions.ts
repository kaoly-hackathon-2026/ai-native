import type { IconName } from "@/components/ui/Icon";
import type { Tone } from "@/components/ui/Tag";
import { bookingOptions, type BookingOption } from "@/lib/planning/booking";
import { findGroups, type StopGroup } from "@/lib/planning/grouping";
import type { PlanningContext } from "@/lib/planning/plan";
import { releasableReturns, type ReleasableReturn } from "@/lib/planning/stock";
import type { Branch, LiveEvent, Stop } from "@/lib/types";

export type Logged = Extract<LiveEvent, { kind: "breakdown_logged" }>;
export type BranchFilter = "all" | Branch;

/** What the office needs to show a breakdown logged by the phone assistant. */
export interface Lookup {
  customer: { name: string; postcode: string; city: string; lat: number; lon: number; branch: Branch };
  machine: { type: string } | null;
}

/** An earlier return already reported this repair as done. Built by scripts/build_trip_checks.py. */
export interface EarlierReturn {
  date: string;
  invoiced: boolean;
  technicianId: string;
}

export type Decision =
  /** options: ways to book it, best first; empty until the customer is found, or when no slot is free. */
  | { kind: "logged"; id: string; branch: Branch | null; event: Logged; options: BookingOption[] }
  | { kind: "part"; id: string; branch: Branch; item: ReleasableReturn }
  | { kind: "group"; id: string; branch: Branch; group: StopGroup }
  | { kind: "check"; id: string; branch: Branch; stop: Stop; earlier: EarlierReturn };

/** One message per kind of decision: its tone and its icon. */
export const LOOK: Record<Decision["kind"], { tone: Tone; icon: IconName }> = {
  logged: { tone: "lost", icon: "alert" },
  check: { tone: "wait", icon: "alert" },
  part: { tone: "kept", icon: "box" },
  group: { tone: "live", icon: "route" },
};

/**
 * Everything that needs a person, most urgent first: breakdowns just logged, trips that may be for nothing,
 * urgent returns whose part is in, groups of visits, then the other returns. Nothing here changes the schedule by itself.
 */
export function decisionsOf({
  stops,
  context,
  logged,
  lookups,
  events,
  mayBeDone,
  day,
  reported,
  branch,
  days,
}: {
  stops: Stop[];
  context: PlanningContext;
  logged: Logged[];
  lookups: Record<string, Lookup>;
  events: LiveEvent[];
  mayBeDone: Record<string, EarlierReturn>;
  day: string;
  reported: Set<string>;
  branch: BranchFilter;
  /** The days of the schedule, in order: a breakdown is booked on one of them. */
  days: readonly string[];
}): Decision[] {
  const parts = releasableReturns(stops, context).map((item): Decision => ({ kind: "part", id: `part-${item.stop.id}`, branch: item.stop.branch, item }));
  const groups = findGroups(stops, context).map((group): Decision => ({ kind: "group", id: group.id, branch: group.branch, group }));
  const entries = logged.map((event): Decision => {
    const found = lookups[event.customerId];
    const options = found
      ? bookingOptions({ stops, context, branch: found.customer.branch, machineType: found.machine?.type ?? null, priority: event.priority, at: found.customer, days })
      : [];
    return { kind: "logged", id: `logged-${event.id}`, branch: found?.customer.branch ?? null, event, options };
  });
  const urgent = parts.filter((d) => d.kind === "part" && d.item.stop.priority === "P1");
  const later = parts.filter((d) => !urgent.includes(d));
  // Only the day on screen, and only until the office has answered. The stop itself never leaves the schedule.
  const answered = new Set(events.flatMap((e) => (e.kind === "trip_checked" ? [e.stopId] : [])));
  const checks = stops
    .filter((s) => mayBeDone[s.id] && s.date === day && !answered.has(s.id) && !reported.has(s.id))
    .map((stop): Decision => ({ kind: "check", id: `check-${stop.id}`, branch: stop.branch, stop, earlier: mayBeDone[stop.id]! }));
  return [...entries, ...checks, ...urgent, ...groups, ...later].filter((d) => branch === "all" || d.branch === null || d.branch === branch);
}

export type StopState = "scheduled" | "in_progress" | "waiting" | "done" | "urgent";

export const STATE: Record<StopState, { text: string; tone: Tone; icon: IconName }> = {
  scheduled: { text: "Scheduled", tone: "plain", icon: "clock" },
  in_progress: { text: "In progress", tone: "live", icon: "wrench" },
  waiting: { text: "Waiting for a part", tone: "wait", icon: "hourglass" },
  done: { text: "Reported", tone: "kept", icon: "check" },
  urgent: { text: "Urgent breakdown, not started", tone: "lost", icon: "alert" },
};

export const stateOf = (stop: Stop, reported: Set<string>): StopState =>
  reported.has(stop.id)
    ? "done"
    : stop.status === "waiting_for_part"
      ? "waiting"
      : stop.status === "in_progress"
        ? "in_progress"
        : stop.priority === "P1" && stop.type === "breakdown"
          ? "urgent"
          : "scheduled";
