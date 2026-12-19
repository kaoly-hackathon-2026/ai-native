"use client";

import type { ReactNode } from "react";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Block, Glass } from "@/components/ui/Card";
import { Choice } from "@/components/ui/Choice";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { longDate } from "@/lib/format";
import { technicianColors } from "@/lib/planning/colors";
import { findGroups, type StopGroup } from "@/lib/planning/grouping";
import { applyEvents, reportedStopIds, technicianName, WAREHOUSE, type PlanningContext } from "@/lib/planning/plan";
import { releasableReturns, type ReleasableReturn } from "@/lib/planning/stock";
import type { Branch, LiveEvent, Priority, Stop } from "@/lib/types";
import { play } from "@/lib/sound";
import { useLiveEvents } from "@/lib/use-live-events";
import { ActivityMap, type MapInset, type MapLink, type MapPoint } from "./ActivityMap";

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

type Panel = "decisions" | "visits";
type StopState = keyof typeof STATE_TEXT;

/** From this width the panel floats over a full-screen map; below, it is a sheet under the map. */
const WIDE = "(min-width: 900px)";
const watchWide = (tell: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};
/** The floating panel covers the left of the map: visits are framed in what stays visible. */
const WIDE_INSET: MapInset = { top: 120, right: 72, bottom: 96, left: 500 };
const NARROW_INSET: MapInset = { top: 48, right: 40, bottom: 64, left: 40 };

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
  const [panel, setPanel] = useState<Panel>("decisions");
  const wide = useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches, () => true);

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
      play("success");
      setSelected(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That did not go through. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const focusStop = stops.find((s) => s.id === focused) ?? null;
  const dayStops = stops.filter((s) => (branch === "all" || s.branch === branch) && s.date === day).sort((a, b) => a.slot.localeCompare(b.slot));
  const visibleCount = dayStops.length;
  const tripsAvailable = decisions.reduce((sum, d) => sum + (d.kind === "group" ? d.group.tripsAvoided : 0), 0);
  const stateOf = (stop: Stop): StopState => (reported.has(stop.id) ? "done" : stop.status === "waiting_for_part" ? "waiting" : stop.status === "in_progress" ? "in_progress" : "scheduled");

  return (
    <main className="relative isolate flex min-h-dvh flex-col min-[900px]:h-dvh min-[900px]:overflow-hidden">
      <div className="relative z-30 min-[900px]:pointer-events-none min-[900px]:absolute min-[900px]:inset-x-0 min-[900px]:top-0 min-[900px]:bg-linear-to-b min-[900px]:from-page/85 min-[900px]:to-transparent min-[900px]:[&_a]:pointer-events-auto min-[900px]:[&_button]:pointer-events-auto">
        <PageHeader>
          <p className="glass-thin flex min-h-11 items-center gap-2.5 rounded-full px-4 text-ink">
            <span className="relative grid size-2.5 place-items-center" aria-hidden>
              {!error && <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ring" />}
              <span className={`size-2.5 rounded-full ${error ? "bg-alert" : "bg-accent"}`} />
            </span>
            {error ? "Offline" : "Live"}
          </p>
        </PageHeader>
      </div>

      <div className="sticky top-0 z-0 h-[46dvh] min-h-80 shrink-0 min-[900px]:absolute min-[900px]:inset-0 min-[900px]:h-auto">
        <ActivityMap points={points} links={links} fit={fit} inset={wide ? WIDE_INSET : NARROW_INSET} onPick={(id) => setFocused(stops.some((s) => s.id === id) ? id : null)} />
        <Legend visits={visibleCount} day={longDate(day)} />
        {focusStop && <StopCard stop={focusStop} context={context} reported={reported.has(focusStop.id)} onClose={() => setFocused(null)} />}
      </div>

      <Glass
        role="complementary"
        aria-label="What needs a decision"
        className="relative z-10 -mt-7 flex flex-1 flex-col gap-5 rounded-b-none px-5 pt-3 pb-12 max-[899px]:bg-page max-[899px]:[-webkit-backdrop-filter:none] max-[899px]:[backdrop-filter:none] min-[900px]:absolute min-[900px]:top-22 min-[900px]:bottom-4 min-[900px]:left-4 min-[900px]:mt-0 min-[900px]:w-[27rem] min-[900px]:flex-none min-[900px]:overflow-y-auto min-[900px]:overscroll-contain min-[900px]:rounded-b-card min-[900px]:pt-5 min-[900px]:pb-6"
      >
        <span aria-hidden className="mx-auto h-1.5 w-10 shrink-0 rounded-full bg-line min-[900px]:hidden" />
        <div className="flex flex-col items-start gap-2">
          <Choice
            label="Branch"
            value={branch}
            onChange={(value) => { setBranch(value); setSelected(null); setFocused(null); }}
            options={[{ value: "all", text: "All" }, { value: "Paris", text: "Paris" }, { value: "Lyon", text: "Lyon" }]}
          />
          <div className="-mx-5 max-w-[calc(100%+2.5rem)] self-stretch overflow-x-auto px-5 py-1 [scrollbar-width:none]">
            <div className="w-max whitespace-nowrap">
              <Choice label="Day" value={day} onChange={(value) => { setDay(value); setFocused(null); }} options={days.map((d) => ({ value: d, text: dayLabel(d) }))} />
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="text-3xl font-medium tracking-tight">{panel === "decisions" ? "Needs a decision" : "Visits"}</h1>
          <Choice
            label="Show"
            value={panel}
            onChange={setPanel}
            options={[{ value: "decisions", text: `Decisions ${decisions.length}` }, { value: "visits", text: `Visits ${visibleCount}` }]}
          />
        </div>
        {error && <Notice>Live updates stopped: {error} They resume by themselves.</Notice>}
        {problem && <Notice>{problem}</Notice>}

        {panel === "decisions" ? (
          <>
            {tripsAvailable > 0 && (
              <Block className="flex items-center gap-4 bg-surface/80">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-page text-ink">
                  <Icon name="van" />
                </span>
                <p>Accepting every group avoids {plural(tripsAvailable, "trip")} this week.</p>
              </Block>
            )}
            {decisions.length === 0 && (
              <div className="flex flex-col items-center gap-3 rounded-block bg-surface/80 px-5 py-10 text-center">
                <span className="grid size-12 place-items-center rounded-full bg-glow-high text-ink">
                  <Icon name="check" />
                </span>
                <p>Nothing needs a decision right now.</p>
              </div>
            )}
            <ul className="-mx-2 flex flex-col gap-1">
              {decisions.map((decision) => (
                <li key={decision.id}>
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
          </>
        ) : (
          <>
            <p className="-mt-3 text-muted">{longDate(day)}</p>
            {dayStops.length === 0 && <p className="rounded-block bg-surface/80 px-5 py-10 text-center">No visit planned that day.</p>}
            <ul className="-mx-2 flex flex-col gap-1">
              {dayStops.map((stop) => {
                const lifted = stop.id === focused;
                return (
                  <li key={stop.id}>
                    <button
                      type="button"
                      aria-pressed={lifted}
                      onClick={() => setFocused(lifted ? null : stop.id)}
                      className={`press flex w-full items-start gap-4 rounded-block px-4 py-3 text-left ${lifted ? "scale-[1.02] bg-page shadow-float" : "hover:bg-page/70"}`}
                    >
                      <span className="w-12 shrink-0 pt-0.5 font-medium tabular-nums">{stop.slot.slice(0, 5)}</span>
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="truncate font-medium">{context.customers[stop.customerId]?.name}</span>
                        <span className="text-muted">
                          {technicianName(context, stop.technicianId)}
                          {stop.priority === "P1" && <span className="text-ink"> · {PRIORITY.P1}</span>}
                        </span>
                        <StateLine state={stateOf(stop)} color={colors.get(stop.technicianId) ?? "gray"} />
                      </span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </>
        )}
      </Glass>
    </main>
  );
}

/** A visit's state in words, with a dot drawn like its mark on the map. */
function StateLine({ state, color }: { state: StopState; color: string }) {
  return (
    <span className="mt-0.5 flex items-center gap-2">
      {state === "done" ? (
        <Icon name="check" size={16} className="text-ink" />
      ) : (
        <span
          aria-hidden
          className={`size-3 shrink-0 rounded-full border-[2.5px] ${state === "in_progress" ? "motion-safe:animate-pulse" : ""}`}
          style={{ borderColor: color, backgroundColor: state === "waiting" ? "transparent" : color }}
        />
      )}
      <span>{STATE_TEXT[state]}</span>
    </span>
  );
}

function Legend({ visits, day }: { visits: number; day: string }) {
  return (
    <div className="glass-thin pointer-events-none absolute bottom-10 left-3 max-w-80 rounded-block px-4 py-3 text-muted min-[900px]:right-4 min-[900px]:bottom-4 min-[900px]:left-auto">
      <p className="font-medium text-ink">{plural(visits, "visit")} · {day}</p>
      <p className="max-sm:hidden">One colour per technician. Large ring: urgent. Hollow: waiting for a part. Grey: reported.</p>
    </div>
  );
}

function StopCard({ stop, context, reported, onClose }: { stop: Stop; context: PlanningContext; reported: boolean; onClose: () => void }) {
  const customer = context.customers[stop.customerId];
  const state = reported ? STATE_TEXT.done : stop.status === "waiting_for_part" ? STATE_TEXT.waiting : stop.status === "in_progress" ? STATE_TEXT.in_progress : STATE_TEXT.scheduled;
  const facts: [IconName, string][] = [
    ["wrench", `${VISIT[stop.type]} · ${PRIORITY[stop.priority]}`],
    ["calendar", `${longDate(stop.date)}, ${stop.slot.replace("-", " to ")}`],
    ["van", `${technicianName(context, stop.technicianId)} · ${state}`],
  ];
  return (
    <Glass key={stop.id} data-sound-on-show="open" className="absolute top-3 right-3 left-3 z-10 animate-pop p-5 min-[560px]:right-auto min-[560px]:w-80 min-[900px]:top-24 min-[900px]:right-4 min-[900px]:left-auto" role="dialog" aria-label="Visit">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xl font-medium tracking-tight">{customer?.name}</p>
          <p className="text-muted">{customer?.city}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="press -mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-page hover:text-ink">
          <Icon name="close" size={20} />
        </button>
      </div>
      <ul className="mt-3 flex flex-col gap-2">
        {facts.map(([icon, text]) => (
          <li key={icon} className="flex items-start gap-3">
            <Icon name={icon} size={20} className="mt-0.5 text-muted" />
            {text}
          </li>
        ))}
        {stop.expectedPart && (
          <li className="flex items-start gap-3 text-muted">
            <Icon name="box" size={20} className="mt-0.5" />
            Part: {context.partNames[stop.expectedPart] ?? "to check"}
          </li>
        )}
      </ul>
    </Glass>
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

  const icon: IconName = decision.kind === "logged" ? "phone" : decision.kind === "part" ? "box" : "van";
  return (
    <div data-sound-on-show={decision.kind === "logged" ? "open" : undefined} className={`flex animate-rise flex-col gap-3 rounded-block p-4 transition-[transform,background-color,box-shadow] duration-200 ${open ? "scale-[1.02] bg-page shadow-float" : "hover:bg-page/70"}`}>
      <button type="button" aria-expanded={open} onClick={onToggle} className="press flex items-start gap-3 rounded-block text-left">
        <span className={`grid size-10 shrink-0 place-items-center rounded-full ${open ? "bg-ink text-on-ink" : "bg-surface text-ink"}`}>
          <Icon name={icon} size={20} />
        </span>
        <span className="block pt-1.5 text-lg leading-snug font-medium tracking-tight">{title}</span>
      </button>
      <div className="flex flex-col pl-13">{detail}</div>
      {action && (
        <Button look={open ? "primary" : "secondary"} onClick={onAccept} disabled={busy} className="ml-13 min-h-12 self-start px-6 text-base">
          {busy ? "Saving" : action}
        </Button>
      )}
    </div>
  );
}
