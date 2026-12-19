"use client";

import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore } from "react";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tag } from "@/components/ui/Tag";
import { longDate } from "@/lib/format";
import { applyEvents, reportedStopIds, technicianName, type PlanningContext } from "@/lib/planning/plan";
import { play } from "@/lib/sound";
import type { Stop } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";
import { ActivityMap, type MapBubble, type MapInset, type MapPoint, type MapRoute } from "./ActivityMap";
import { DecisionCard } from "./DecisionCard";
import { decisionsOf, STATE, stateOf, type BranchFilter, type Decision, type EarlierReturn, type Logged, type Lookup } from "./decisions";

export type { EarlierReturn } from "./decisions";

type Point = [number, number];
type Panel = "decisions" | "visits";

/** From this width the panel floats over the map, bottom left; below, it is a sheet at the bottom. */
const WIDE = "(min-width: 900px)";
const watchWide = (tell: () => void) => {
  const query = window.matchMedia(WIDE);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};
const WIDE_INSET: MapInset = { top: 130, right: 240, bottom: 90, left: 560 };
/** On a phone the sheet covers the bottom of the map: the visits are framed above it. */
const narrowInset = (): MapInset => {
  const height = typeof window === "undefined" ? 800 : window.innerHeight;
  // Held sideways, a phone has no room to spare around the visits.
  const short = height < 500;
  return { top: short ? 30 : 110, right: 40, bottom: Math.round(height * 0.64) + (short ? 4 : 24), left: 40 };
};

const dayLabel = (date: string) => new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", timeZone: "UTC" }).format(new Date(date));
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;
const bySlot = (a: Stop, b: Stop) => a.slot.localeCompare(b.slot);

/** The scheduler's one view: the day on the map, and what needs a person in one floating panel. */
export function ActivityView({ stops: initial, context: planning, today, mayBeDone = {} }: { stops: Stop[]; context: PlanningContext; today: string; mayBeDone?: Record<string, EarlierReturn> }) {
  const { events, error, send } = useLiveEvents("Office");
  const days = useMemo(() => [...new Set(initial.map((s) => s.date))].sort(), [initial]);
  const [branch, setBranch] = useState<BranchFilter>("all");
  const [day, setDay] = useState(days.includes(today) ? today : (days[0] ?? today));
  const [panel, setPanel] = useState<Panel>("decisions");
  const [selected, setSelected] = useState<string | null>(null);
  const [focused, setFocused] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);
  const [problem, setProblem] = useState<string | null>(null);
  const [handled, setHandled] = useState<{ id: string; text: string }[]>([]);
  const [lookups, setLookups] = useState<Record<string, Lookup>>({});
  const asked = useRef(new Set<string>());
  const wide = useSyncExternalStore(watchWide, () => window.matchMedia(WIDE).matches, () => true);

  const stops = useMemo(() => applyEvents(initial, events), [initial, events]);
  const reported = useMemo(() => reportedStopIds(events), [events]);
  const calls = useMemo(() => events.filter((e): e is Logged => e.kind === "breakdown_logged").slice(-12), [events]);
  // Breakdowns logged by the phone assistant and not booked yet: the three latest.
  const logged = useMemo(() => {
    const booked = new Set(events.flatMap((e) => (e.kind === "breakdown_scheduled" ? [e.loggedId] : [])));
    return calls.filter((e) => !booked.has(e.id)).slice(-3).reverse();
  }, [calls, events]);

  // A breakdown logged by the phone assistant: find where the customer is, once. Booked ones too, to show their visit on the map.
  useEffect(() => {
    for (const { customerId, machineId } of calls) {
      if (asked.current.has(customerId)) continue;
      asked.current.add(customerId);
      const query = new URLSearchParams({ customer: customerId, ...(machineId ? { machine: machineId } : {}) });
      fetch(`/activity/lookup?${query}`)
        .then((r) => (r.ok ? (r.json() as Promise<Lookup>) : null))
        .then((found) => found && setLookups((known) => ({ ...known, [customerId]: found })))
        .catch(() => asked.current.delete(customerId));
    }
  }, [calls]);

  // Customers who called are not all in today's schedule: what the lookup found joins what the planning knows.
  const context = useMemo<PlanningContext>(
    () => ({ ...planning, customers: { ...Object.fromEntries(Object.entries(lookups).map(([id, found]) => [id, found.customer])), ...planning.customers } }),
    [planning, lookups],
  );

  const decisions = useMemo(
    () => decisionsOf({ stops, context, logged, lookups, events, mayBeDone, day, reported, branch, days }),
    [stops, context, logged, lookups, events, mayBeDone, day, reported, branch, days],
  );
  const current = decisions.find((d) => d.id === selected) ?? null;
  const place = useCallback((stop: Stop | undefined): Point | null => {
    const at = stop ? context.customers[stop.customerId] : undefined;
    return at ? [at.lon, at.lat] : null;
  }, [context.customers]);
  const stopById = useMemo(() => new Map(stops.map((s) => [s.id, s])), [stops]);
  const dayOf = useCallback(
    (technicianId: string, date: string) => stops.filter((s) => s.technicianId === technicianId && s.date === date).sort(bySlot),
    [stops],
  );

  const involved = useMemo(() => {
    if (current?.kind === "group") return new Set(current.group.stopIds);
    if (current?.kind === "part") return new Set([current.item.stop.id]);
    if (current?.kind === "check") return new Set([current.stop.id]);
    return new Set<string>(focused ? [focused] : []);
  }, [current, focused]);

  const dayStops = useMemo(() => stops.filter((s) => (branch === "all" || s.branch === branch) && s.date === day).sort(bySlot), [stops, branch, day]);

  const points = useMemo<MapPoint[]>(() => {
    const shown = stops.filter((s) => ((branch === "all" || s.branch === branch) && s.date === day) || involved.has(s.id));
    const marks = shown.flatMap((s): MapPoint[] => {
      const at = place(s);
      return at ? [{ id: s.id, lon: at[0], lat: at[1], tone: STATE[stateOf(s, reported)].tone, involved: involved.has(s.id) }] : [];
    });
    for (const d of decisions) {
      if (d.kind !== "logged") continue;
      const at = lookups[d.event.customerId]?.customer;
      if (at) marks.push({ id: d.id, lon: at.lon, lat: at.lat, tone: "lost", involved: d.id === selected });
    }
    return marks;
  }, [stops, branch, day, involved, place, reported, decisions, lookups, selected]);

  /** A technician's day as the thick route; for a group, the trips that would disappear, dashed. */
  const routes = useMemo<MapRoute[]>(() => {
    const path = (list: Stop[]): Point[] => list.flatMap((s) => {
      const at = place(s);
      return at ? [at] : [];
    });
    if (current?.kind === "group") {
      const { group } = current;
      const receiving: MapRoute = { kind: "main", path: path(group.stopIds.flatMap((id) => stopById.get(id) ?? [])) };
      const gone = group.moves.map((move): MapRoute => {
        const before = dayOf(move.fromTechnicianId, move.fromDate);
        const at = before.findIndex((s) => s.id === move.stopId);
        return { kind: "gone", path: path(at < 0 ? [] : before.slice(Math.max(at - 1, 0), at + 2)) };
      });
      return [...gone, receiving];
    }
    const stop = focused ? stopById.get(focused) : current?.kind === "part" ? current.item.stop : current?.kind === "check" ? current.stop : undefined;
    return stop ? [{ kind: "main", path: path(dayOf(stop.technicianId, stop.date)) }] : [];
  }, [current, focused, stopById, dayOf, place]);

  const bubble = useMemo<MapBubble | null>(() => {
    const stop = focused ? stopById.get(focused) : current?.kind === "part" ? current.item.stop : current?.kind === "check" ? current.stop : undefined;
    const at = place(stop);
    if (!stop || !at) {
      const logged = current?.kind === "logged" ? lookups[current.event.customerId]?.customer : undefined;
      return logged ? { lon: logged.lon, lat: logged.lat, text: `${logged.name} · just called` } : null;
    }
    const who = context.technicians[stop.technicianId]?.firstName ?? technicianName(context, stop.technicianId);
    return { lon: at[0], lat: at[1], text: `${who} · ${stop.slot.slice(0, 5)} · ${context.customers[stop.customerId]?.name ?? ""}` };
  }, [focused, current, stopById, place, context, lookups]);

  const fit = useMemo<Point[]>(() => {
    const wanted = involved.size > 0 || current ? points.filter((p) => p.involved) : points;
    const routePoints = routes.flatMap((r) => r.path);
    const all = [...(wanted.length ? wanted : points).map((p): Point => [p.lon, p.lat]), ...(involved.size > 0 ? routePoints : [])];
    return all;
  }, [points, involved, current, routes]);

  const choose = (decision: Decision) => {
    setSelected((now) => (now === decision.id ? null : decision.id));
    setFocused(null);
    if (decision.kind === "group") setDay(decision.group.date);
    if (decision.kind === "part") setDay(decision.item.stop.date);
    if (decision.kind === "logged" && decision.options[0]) setDay(decision.options[0].date);
  };

  /** Saved first; then the sound, the folded card and the map follow. */
  const commit = async (decision: Decision, text: string, run: () => Promise<unknown>) => {
    setBusy(decision.id);
    setProblem(null);
    try {
      await run();
      play("success");
      setHandled((list) => [{ id: decision.id, text }, ...list]);
      setSelected(null);
    } catch (e) {
      setProblem(e instanceof Error ? e.message : "That did not go through. Try again.");
    } finally {
      setBusy(null);
    }
  };

  const tripsAvailable = decisions.reduce((sum, d) => sum + (d.kind === "group" ? d.group.tripsAvoided : 0), 0);
  const byTechnician = useMemo(() => {
    const groups = new Map<string, Stop[]>();
    for (const stop of dayStops) groups.set(stop.technicianId, [...(groups.get(stop.technicianId) ?? []), stop]);
    return [...groups.entries()].sort(([a], [b]) => technicianName(context, a).localeCompare(technicianName(context, b)));
  }, [dayStops, context]);

  return (
    <div className="relative isolate h-dvh overflow-hidden">
      <div className="pointer-events-none relative z-30 bg-linear-to-b from-[#eef3f6]/90 to-transparent [&_a]:pointer-events-auto [&_button]:pointer-events-auto">
        <PageHeader>
          {error ? (
            <Tag tone="lost" icon="alert">
              Offline
            </Tag>
          ) : (
            <Tag tone="live">
              <span className="relative grid size-2.5 place-items-center" aria-hidden>
                <span className="absolute inset-0 rounded-full bg-live motion-safe:animate-ring" />
                <span className="size-2.5 rounded-full bg-live" />
              </span>
              Live
            </Tag>
          )}
        </PageHeader>
      </div>

      <aside
        aria-label="Today, live"
        className="glass absolute inset-x-0 bottom-0 z-20 flex max-h-[62dvh] flex-col rounded-t-card min-[900px]:bottom-4 min-[900px]:left-4 min-[900px]:max-h-[min(70dvh,46rem)] min-[900px]:w-[30rem] min-[900px]:rounded-card"
      >
        <div className="flex shrink-0 flex-col gap-3 border-b border-ink/8 px-5 pt-4 pb-3">
          <span aria-hidden className="mx-auto -mt-1 h-1.5 w-10 rounded-full bg-ink/15 min-[900px]:hidden" />
          <h1 className="sr-only">Today, live</h1>
          <div className="flex flex-wrap items-center gap-2">
            <Choice
              label="Branch"
              value={branch}
              onChange={(value) => {
                setBranch(value);
                setSelected(null);
                setFocused(null);
              }}
              options={[
                { value: "all", text: "Both" },
                { value: "Paris", text: "Paris" },
                { value: "Lyon", text: "Lyon" },
              ]}
            />
            <div className="min-w-0 flex-1">
              <Choice
                label="Day"
                value={day}
                onChange={(value) => {
                  setDay(value);
                  setFocused(null);
                }}
                options={days.map((d) => ({ value: d, text: dayLabel(d) }))}
              />
            </div>
          </div>
          <div className="flex items-end gap-6">
            <button type="button" onClick={() => setPanel("decisions")} aria-pressed={panel === "decisions"} className="press group flex items-baseline gap-2 rounded-block text-left">
              <span className="figure text-3xl font-light! sm:text-4xl">{decisions.length}</span>
              <span className={`border-b-2 pb-0.5 whitespace-nowrap ${panel === "decisions" ? "border-ink text-ink" : "border-transparent text-muted group-hover:text-ink"}`}>to decide</span>
            </button>
            <button type="button" onClick={() => setPanel("visits")} aria-pressed={panel === "visits"} className="press group flex items-baseline gap-2 rounded-block text-left">
              <span className="figure text-3xl font-light! sm:text-4xl">{dayStops.length}</span>
              <span className={`border-b-2 pb-0.5 whitespace-nowrap ${panel === "visits" ? "border-ink text-ink" : "border-transparent text-muted group-hover:text-ink"}`}>
                {dayStops.length === 1 ? "visit" : "visits"}
                <span className="max-sm:hidden"> · {longDate(day)}</span>
              </span>
            </button>
          </div>
        </div>

        <div className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto overscroll-contain px-3 pt-3 pb-4">
          {error && <Notice>Live updates stopped: {error} They resume by themselves.</Notice>}
          {problem && <Notice>{problem}</Notice>}

          {panel === "decisions" ? (
            <>
              {tripsAvailable > 0 && (
                <p className="flex items-center gap-3 rounded-block bg-live-soft px-4 py-3 text-live">
                  <Icon name="route" size={22} />
                  <span>Accepting every group avoids {plural(tripsAvailable, "trip")} this week.</span>
                </p>
              )}
              {handled.map((h) => (
                <p key={h.id} className="flex animate-rise items-center gap-3 rounded-block px-4 py-2 text-ink">
                  <span className="grid size-6 shrink-0 place-items-center rounded-full bg-kept text-on-ink">
                    <Icon name="check" size={16} />
                  </span>
                  {h.text}
                </p>
              ))}
              {decisions.length === 0 && (
                <p className="flex items-center gap-3 rounded-block bg-kept-soft px-4 py-6 text-ink">
                  <Icon name="check" size={22} className="text-kept" />
                  Nothing needs a decision right now.
                </p>
              )}
              <ul className="flex flex-col gap-2">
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
                      onAnswer={(answer) =>
                        decision.kind === "check" &&
                        commit(decision, `${context.customers[decision.stop.customerId]?.name}: ${answer === "keep" ? "trip kept" : "repair confirmed"}.`, () =>
                          send({ kind: "trip_checked", stopId: decision.stop.id, answer }),
                        )
                      }
                      onAccept={(option) => {
                        if (decision.kind === "logged" && option && decision.branch) {
                          const { event, branch: home } = decision;
                          const name = lookups[event.customerId]?.customer.name ?? "The customer";
                          void commit(decision, `${name}: visit booked ${dayLabel(option.date)}, ${option.slot.slice(0, 5)}, with ${technicianName(context, option.technicianId).replace(/\.$/, "")}.`, async () => {
                            await send({
                              kind: "breakdown_scheduled",
                              loggedId: event.id,
                              customerId: event.customerId,
                              machineId: event.machineId,
                              priority: event.priority,
                              branch: home,
                              technicianId: option.technicianId,
                              date: option.date,
                              slot: option.slot,
                            });
                            setDay(option.date);
                          });
                        }
                        if (decision.kind === "part")
                          void commit(decision, `Return scheduled for ${context.customers[decision.item.stop.customerId]?.name}.`, () => send({ kind: "return_scheduled", stopId: decision.item.stop.id }));
                        if (decision.kind === "group")
                          void commit(decision, `${decision.group.city}: group accepted, ${plural(decision.group.tripsAvoided, "trip")} avoided.`, () =>
                            send({ kind: "stops_grouped", stopIds: decision.group.stopIds, date: decision.group.date, technicianId: decision.group.technicianId }),
                          );
                      }}
                    />
                  </li>
                ))}
              </ul>
            </>
          ) : (
            <>
              {dayStops.length === 0 && <p className="px-4 py-8 text-center text-muted">No visit planned that day.</p>}
              {byTechnician.map(([technicianId, list]) => (
                <section key={technicianId} aria-label={technicianName(context, technicianId)} className="flex flex-col">
                  <h2 className="flex items-center gap-2 px-3 pt-3 pb-1 font-medium">
                    <Icon name="van" size={18} className="text-muted" />
                    {technicianName(context, technicianId)}
                  </h2>
                  <ul className="flex flex-col">
                    {list.map((stop) => {
                      const state = STATE[stateOf(stop, reported)];
                      const lifted = stop.id === focused;
                      return (
                        <li key={stop.id}>
                          <button
                            type="button"
                            aria-pressed={lifted}
                            onClick={() => {
                              setSelected(null);
                              setFocused(lifted ? null : stop.id);
                            }}
                            className={`press flex w-full items-center gap-3 rounded-block px-3 py-2.5 text-left transition-[background,box-shadow] duration-200 ${lifted ? "bg-page shadow-float" : "hover:bg-page/70"}`}
                          >
                            <span className="w-12 shrink-0 font-medium tabular-nums">{stop.slot.slice(0, 5)}</span>
                            <span className="min-w-0 flex-1 truncate">{context.customers[stop.customerId]?.name}</span>
                            <Tag tone={state.tone} icon={state.icon}>
                              {state.text}
                            </Tag>
                          </button>
                        </li>
                      );
                    })}
                  </ul>
                </section>
              ))}
            </>
          )}
        </div>
      </aside>

      <div className="absolute inset-0 z-0 [mask-image:linear-gradient(to_bottom,transparent,#000_7rem,#000_calc(100%-3rem),transparent)]">
        <ActivityMap
          points={points}
          routes={routes}
          bubble={bubble}
          fit={fit}
          inset={wide ? WIDE_INSET : narrowInset()}
          onPick={(id) => {
            setSelected(null);
            const stop = stopById.get(id);
            if (stop) {
              setFocused((now) => (now === id ? null : id));
              setPanel("visits");
            }
          }}
        />
      </div>
      <p className="pointer-events-none absolute right-14 bottom-4 z-10 hidden rounded-full bg-page/70 px-3 py-1 text-sm text-muted min-[900px]:block">
        Real visits. Positions are approximate; routes join the visits in slot order.
      </p>
    </div>
  );
}
