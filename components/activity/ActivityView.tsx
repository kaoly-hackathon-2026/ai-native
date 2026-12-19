"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { longDate } from "@/lib/format";
import { technicianColors } from "@/lib/planning/colors";
import { findGroups, type StopGroup } from "@/lib/planning/grouping";
import { applyEvents, reportedStopIds, technicianName, WAREHOUSE, type PlanningContext } from "@/lib/planning/plan";
import { releasableReturns, type ReleasableReturn } from "@/lib/planning/stock";
import type { Branch, LiveEvent, Priority, Stop } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";
import { ActivityMap, type MapLink, type MapPoint } from "./ActivityMap";

type BranchFilter = "all" | Branch;
type Logged = Extract<LiveEvent, { kind: "breakdown_logged" }>;
interface Lookup {
  customer: { name: string; postcode: string; city: string; lat: number; lon: number; branch: Branch };
  machine: { type: string } | null;
}

type Decision =
  | { kind: "logged"; id: string; branch: Branch | null; event: Logged }
  | { kind: "part"; id: string; branch: Branch; item: ReleasableReturn }
  | { kind: "group"; id: string; branch: Branch; group: StopGroup }
  | { kind: "check"; id: string; branch: Branch; stop: Stop; earlier: EarlierReturn };

/** An earlier return already reported this repair as done. Built by scripts/build_trip_checks.py. */
export interface EarlierReturn {
  date: string;
  invoiced: boolean;
  technicianId: string;
}

const PRIORITY: Record<Priority, string> = { P1: "Urgent", P2: "Soon", P3: "Routine" };
const VISIT = { breakdown: "Breakdown", return: "Return visit", preventive: "Preventive visit", installation: "Installation", leak_check: "Leak check", quote_visit: "Quote visit" } as const;
const STATE_TEXT = { scheduled: "Scheduled", in_progress: "In progress", waiting: "Waiting for a part", done: "Reported", logged: "Just logged" } as const;

const dayLabel = (date: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date));
const dayMonth = (date: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function ActivityView({ stops: initial, context, today, mayBeDone = {} }: { stops: Stop[]; context: PlanningContext; today: string; mayBeDone?: Record<string, EarlierReturn> }) {
  const { events, error, send } = useLiveEvents("Office");
  const days = useMemo(() => [...new Set(initial.map((s) => s.date))].sort(), [initial]);
  const [branch, setBranch] = useState<BranchFilter>("all");
  const [day, setDay] = useState(days.includes(today) ? today : (days[0] ?? today));
  const [selected, setSelected] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [lookups, setLookups] = useState<Record<string, Lookup>>({});
  const asked = useRef(new Set<string>());

  const stops = useMemo(() => applyEvents(initial, events), [initial, events]);
  const reported = useMemo(() => reportedStopIds(events), [events]);
  const colors = useMemo(() => technicianColors(Object.keys(context.technicians)), [context.technicians]);
  const logged = useMemo(() => events.filter((e): e is Logged => e.kind === "breakdown_logged").slice(-3).reverse(), [events]);

  useEffect(() => {
    for (const { customerId, machineId } of logged) {
      if (asked.current.has(customerId)) continue;
      asked.current.add(customerId);
      const query = new URLSearchParams({ customer: customerId, ...(machineId ? { machine: machineId } : {}) });
      fetch(`/activity/lookup?${query}`)
        .then((r) => (r.ok ? (r.json() as Promise<Lookup>) : null))
        .then((found) => found && setLookups((known) => ({ ...known, [customerId]: found })))
        .catch(() => asked.current.delete(customerId));
    }
  }, [logged]);

  const decisions = useMemo<Decision[]>(() => {
    const parts = releasableReturns(stops, context).map((item): Decision => ({ kind: "part", id: `part-${item.stop.id}`, branch: item.stop.branch, item }));
    const groups = findGroups(stops, context).map((group): Decision => ({ kind: "group", id: group.id, branch: group.branch, group }));
    const entries = logged.map((event): Decision => ({ kind: "logged", id: `logged-${event.id}`, branch: (lookups[event.customerId]?.customer.branch ?? null), event }));
    const urgent = parts.filter((d) => d.kind === "part" && d.item.stop.priority === "P1");
    const later = parts.filter((d) => !urgent.includes(d));
    // Only the day on screen, and only until the office has answered. The stop itself never leaves the schedule.
    const answered = new Set(events.flatMap((e) => (e.kind === "trip_checked" ? [e.stopId] : [])));
    const checks = stops
      .filter((s) => mayBeDone[s.id] && s.date === day && !answered.has(s.id) && !reported.has(s.id))
      .map((stop): Decision => ({ kind: "check", id: `check-${stop.id}`, branch: stop.branch, stop, earlier: mayBeDone[stop.id]! }));
    return [...entries, ...checks, ...urgent, ...groups, ...later].filter((d) => branch === "all" || d.branch === null || d.branch === branch);
  }, [stops, context, logged, lookups, branch, events, mayBeDone, day, reported]);

  const current = decisions.find((d) => d.id === selected) ?? null;
  const involved = useMemo(() => {
    if (current?.kind === "group") return new Set(current.group.stopIds);
    if (current?.kind === "part") return new Set([current.item.stop.id]);
    if (current?.kind === "check") return new Set([current.stop.id]);
    return new Set<string>();
  }, [current]);

  const where = useCallback((id: string) => context.customers[stops.find((s) => s.id === id)?.customerId ?? ""] ?? null, [stops, context.customers]);

  const points = useMemo<MapPoint[]>(() => {
    const shown = stops.filter((s) => (branch === "all" || s.branch === branch) && (s.date === day || involved.has(s.id)));
    const marks = shown.flatMap((s): MapPoint[] => {
      const place = context.customers[s.customerId];
      if (!place) return [];
      const state = reported.has(s.id) ? "done" : s.status === "waiting_for_part" ? "waiting" : s.status === "in_progress" ? "in_progress" : "scheduled";
      return [{ id: s.id, lon: place.lon, lat: place.lat, color: colors.get(s.technicianId) ?? "gray", urgent: s.priority === "P1", state, involved: involved.has(s.id) }];
    });
    if (current?.kind === "logged") {
      const place = lookups[current.event.customerId]?.customer;
      if (place) marks.push({ id: current.id, lon: place.lon, lat: place.lat, color: "gray", urgent: current.event.priority === "P1", state: "logged", involved: true });
    }
    return marks;
  }, [stops, branch, day, involved, reported, colors, context.customers, current, lookups]);

  const links = useMemo<MapLink[]>(() => {
    if (current?.kind !== "group") return [];
    const target = where(current.group.stopIds[0]!);
    return current.group.moves.flatMap((m) => {
      const from = where(m.stopId);
      return from && target ? [{ from: [from.lon, from.lat] as [number, number], to: [target.lon, target.lat] as [number, number] }] : [];
    });
  }, [current, where]);

  const fit = useMemo<[number, number][]>(() => {
    const wanted = current ? points.filter((p) => p.involved) : points;
    return (wanted.length ? wanted : points).map((p) => [p.lon, p.lat]);
  }, [points, current]);

  const choose = (decision: Decision) => {
    setSelected((now) => (now === decision.id ? null : decision.id));
    setFocused(null);
    if (decision.kind === "group") setDay(decision.group.date);
    if (decision.kind === "part") setDay(decision.item.stop.date);
  };

  const commit = async (id: string, run: () => Promise<unknown>) => {
    setBusy(id);
    setProblem(null);
    try {
      await run();
      setSelected(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That did not go through. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const focusStop = stops.find((s) => s.id === focused) ?? null;
  const visibleCount = stops.filter((s) => (branch === "all" || s.branch === branch) && s.date === day).length;
  const tripsAvailable = decisions.reduce((sum, d) => sum + (d.kind === "group" ? d.group.tripsAvoided : 0), 0);

  return (
    <main className="flex h-dvh flex-col">
      <PageHeader>
        <div className="flex flex-wrap items-center gap-3">
          <Choice
            label="Branch"
            value={branch}
            onChange={(value) => { setBranch(value); setSelected(null); setFocused(null); }}
            options={[{ value: "all", text: "All" }, { value: "Paris", text: "Paris" }, { value: "Lyon", text: "Lyon" }]}
          />
          <Choice label="Day" value={day} onChange={(value) => { setDay(value); setFocused(null); }} options={days.map((d) => ({ value: d, text: dayLabel(d) }))} />
        </div>
      </PageHeader>

      <div className="flex min-h-0 flex-1 flex-col md:flex-row">
        <div className="relative h-[40dvh] shrink-0 md:h-auto md:flex-1">
          <ActivityMap points={points} links={links} fit={fit} onPick={(id) => setFocused(stops.some((s) => s.id === id) ? id : null)} />
          <Legend visits={visibleCount} day={longDate(day)} />
          {focusStop && <StopCard stop={focusStop} context={context} reported={reported.has(focusStop.id)} onClose={() => setFocused(null)} />}
        </div>

        <aside className="flex min-h-0 flex-1 flex-col gap-5 overflow-y-auto border-t border-line px-5 py-6 md:w-[25rem] md:flex-none md:border-t-0 md:border-l" aria-label="What needs a decision">
          <div className="flex items-baseline justify-between gap-4">
            <h1 className="text-2xl font-medium tracking-tight">Needs a decision</h1>
            <p className="flex items-center gap-2 text-muted">
              <span aria-hidden className={`size-2 rounded-full ${error ? "bg-alert" : "bg-accent"}`} />
              {error ? "Offline" : "Live"}
            </p>
          </div>
          {error && <Notice>Live updates stopped: {error} They resume by themselves.</Notice>}
          {problem && <Notice>{problem}</Notice>}
          {tripsAvailable > 0 && <p className="text-muted">Accepting every group avoids {plural(tripsAvailable, "trip")} this week.</p>}
          {decisions.length === 0 && <p className="text-muted">Nothing needs a decision right now.</p>}
          <ul className="flex flex-col">
            {decisions.map((decision) => (
              <li key={decision.id} className="border-t border-line">
                <DecisionCard
                  decision={decision}
                  context={context}
                  stops={stops}
                  lookup={decision.kind === "logged" ? lookups[decision.event.customerId] : undefined}
                  open={decision.id === selected}
                  busy={busy === decision.id}
                  onToggle={() => choose(decision)}
                  onAnswer={(answer) => commit(decision.id, () => (decision.kind === "check" ? send({ kind: "trip_checked", stopId: decision.stop.id, answer }) : Promise.resolve()))}
                  onAccept={() =>
                    commit(decision.id, () =>
                      decision.kind === "part"
                        ? send({ kind: "return_scheduled", stopId: decision.item.stop.id })
                        : decision.kind === "group"
                          ? send({ kind: "stops_grouped", stopIds: decision.group.stopIds, date: decision.group.date, technicianId: decision.group.technicianId })
                          : Promise.resolve(),
                    )
                  }
                />
              </li>
            ))}
          </ul>
        </aside>
      </div>
    </main>
  );
}

function Legend({ visits, day }: { visits: number; day: string }) {
  return (
    <div className="pointer-events-none absolute bottom-3 left-3 max-w-72 rounded-card bg-page/95 px-4 py-3 text-sm text-muted">
      <p className="font-medium text-ink">{plural(visits, "visit")} · {day}</p>
      <p>One colour per technician. Large ring: urgent. Hollow: waiting for a part. Grey: reported.</p>
    </div>
  );
}

function StopCard({ stop, context, reported, onClose }: { stop: Stop; context: PlanningContext; reported: boolean; onClose: () => void }) {
  const customer = context.customers[stop.customerId];
  const state = reported ? STATE_TEXT.done : stop.status === "waiting_for_part" ? STATE_TEXT.waiting : stop.status === "in_progress" ? STATE_TEXT.in_progress : STATE_TEXT.scheduled;
  return (
    <div className="absolute top-3 left-3 w-72 rounded-card bg-page p-4 shadow-lg" role="dialog" aria-label="Visit">
      <p className="font-medium">{customer?.name}</p>
      <p className="text-muted">{customer?.city}</p>
      <p className="mt-2">{VISIT[stop.type]} · {PRIORITY[stop.priority]}</p>
      <p>{longDate(stop.date)}, {stop.slot.replace("-", " to ")}</p>
      <p>{technicianName(context, stop.technicianId)} · {state}</p>
      {stop.expectedPart && <p className="text-muted">Part: {context.partNames[stop.expectedPart] ?? "to check"}</p>}
      <Button look="quiet" onClick={onClose} className="mt-1 -ml-3">Close</Button>
    </div>
  );
}

function DecisionCard({ decision, context, stops, lookup, open, busy, onToggle, onAccept, onAnswer }: {
  decision: Decision; context: PlanningContext; stops: Stop[]; lookup: Lookup | undefined; open: boolean; busy: boolean; onToggle: () => void; onAccept: () => void;
  onAnswer: (answer: "keep" | "already_done") => void;
}) {
  let title = "";
  let detail: ReactNode = null;
  let action: string | null = null;

  if (decision.kind === "logged") {
    const { event } = decision;
    title = lookup ? `${lookup.customer.name} just called` : "A customer just called";
    const home = lookup?.customer.branch;
    detail = (
      <>
        <p>“{event.symptom}”</p>
        <p className="text-muted">{PRIORITY[event.priority]}{lookup ? ` · ${lookup.customer.city}` : ""}{lookup?.machine ? ` · ${lookup.machine.type}` : ""}</p>
        {event.parts.length > 0 && (
          <ul className="mt-2 text-muted">
            {event.parts.map((ref) => {
              const units = context.warehouse[ref];
              const stock = units && home ? `${units[home]} in ${WAREHOUSE[home]}` : "stock to check";
              return <li key={ref}>{context.partNames[ref] ?? "Part to check"}: {stock}</li>;
            })}
          </ul>
        )}
      </>
    );
  } else if (decision.kind === "check") {
    const { stop, earlier } = decision;
    title = `${context.customers[stop.customerId]?.name}: this repair may already be done`;
    detail = (
      <>
        <p>
          {technicianName(context, earlier.technicianId)} came back on {dayMonth(earlier.date)} and reported it fixed{earlier.invoiced ? ", invoiced" : ""}. Another return is booked.
        </p>
        <p className="text-muted">{VISIT[stop.type]} · {longDate(stop.date)}, {stop.slot.replace("-", " to ")} · {technicianName(context, stop.technicianId)}</p>
      </>
    );
    return (
      <div className="flex flex-col gap-3 py-4">
        <button type="button" aria-expanded={open} onClick={onToggle} className="rounded-card text-left transition-colors duration-150 hover:text-accent">
          <span className="block text-lg font-medium tracking-tight">{title}</span>
        </button>
        <div className="flex flex-col">{detail}</div>
        <div className="flex flex-wrap gap-3">
          <Button look="secondary" onClick={() => onAnswer("already_done")} disabled={busy} className="min-h-12">
            {busy ? "Saving" : "Repair confirmed"}
          </Button>
          <Button look="secondary" onClick={() => onAnswer("keep")} disabled={busy} className="min-h-12">
            Keep the trip
          </Button>
        </div>
      </div>
    );
  } else if (decision.kind === "part") {
    const { item } = decision;
    const customer = context.customers[item.stop.customerId];
    const partName = context.partNames[item.part] ?? "The part";
    const place = item.from === item.stop.branch ? WAREHOUSE[item.from] : `${WAREHOUSE[item.from]}, at the other branch`;
    title = `The part is in ${place}. Schedule the return?`;
    detail = (
      <>
        <p>{partName} for {customer?.name}</p>
        <p className="text-muted">{PRIORITY[item.stop.priority]} · {longDate(item.stop.date)}, {item.stop.slot.replace("-", " to ")} · {technicianName(context, item.stop.technicianId)}</p>
      </>
    );
    action = "Schedule the return";
  } else {
    const { group } = decision;
    title = `${group.city}: ${plural(group.tripsAvoided, "trip")} avoided`;
    detail = (
      <>
        <p>{group.reason}</p>
        {open && (
          <ul className="mt-3 flex flex-col gap-1 text-muted">
            {group.moves.map((move) => {
              const stop = stops.find((s) => s.id === move.stopId);
              return (
                <li key={move.stopId}>
                  {context.customers[stop?.customerId ?? ""]?.name}: {longDate(move.fromDate)}, {technicianName(context, move.fromTechnicianId)}
                </li>
              );
            })}
          </ul>
        )}
      </>
    );
    action = "Accept the group";
  }

  return (
    <div className="flex flex-col gap-3 py-4">
      <button type="button" aria-expanded={open} onClick={onToggle} className="rounded-card text-left transition-colors duration-150 hover:text-accent">
        <span className="block text-lg font-medium tracking-tight">{title}</span>
      </button>
      <div className="flex flex-col">{detail}</div>
      {action && (
        <Button look="secondary" onClick={onAccept} disabled={busy} className="min-h-12 self-start">
          {busy ? "Saving" : action}
        </Button>
      )}
    </div>
  );
}
