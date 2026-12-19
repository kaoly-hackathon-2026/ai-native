"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { IsoScene, type Pins, type SceneView } from "@/components/scene/IsoScene";
import { Icon } from "@/components/ui/Icon";
import { SoundToggle } from "@/components/ui/Sounds";
import { Tag } from "@/components/ui/Tag";
import type { ReplayVisit } from "@/lib/replay/day";
import { APPROVED, BEATS, clockAt, DRIVE, FILM_LENGTH, momentAt, STARTS, STEP } from "@/lib/replay/film";
import type { FilmFacts } from "@/lib/replay/story";
import { endOf, type Roads } from "@/lib/replay/timeline";
import { play as sound } from "@/lib/sound";
import { CallCard, EngineInvoice, MondayCard, PartCard, ReportCard, SentInvoice } from "./cards";
import { frameAt, LINE_EVERY, prepareDay, waveDoneAt } from "./day";
import { End, HONESTY } from "./End";
import { LogLine } from "./Log";
import { linesOf, whole } from "./script";
import { StillFilm } from "./StillFilm";
import { usePlayer } from "./use-player";

const canFilm = () => {
  if (document.documentElement.classList.contains("lite")) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
};

/** The home page: one breakdown, from the call to the cash. The repair's route runs down the panel; the log says who does what. */
export function Film({ visits, roads, facts }: { visits: ReplayVisit[]; roads: Roads; facts: FilmFacts }) {
  const day = useMemo(() => prepareDay(visits, roads, facts), [visits, roads, facts]);
  const lines = useMemo(() => linesOf(facts), [facts]);
  const { exact, second, playing, setPlaying, seek } = usePlayer(FILM_LENGTH);
  const [still, setStill] = useState(false);
  const [wide, setWide] = useState(true);

  useEffect(() => {
    // Only known in the browser, so decided after the first image.
    if (!canFilm()) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setStill(true);
      return;
    }
    const query = window.matchMedia("(min-width: 1020px)");
    const tell = () => setWide(window.innerWidth >= 1020);
    tell();
    query.addEventListener("change", tell);
    window.addEventListener("resize", tell);
    // Nothing waits for a click: the film starts by itself.
    const start = setTimeout(() => {
      tell();
      setPlaying(true);
    }, 600);
    return () => {
      query.removeEventListener("change", tell);
      window.removeEventListener("resize", tell);
      clearTimeout(start);
    };
  }, [setPlaying]);

  const moment = momentAt(second);
  const { id, local, index, step } = moment;
  const focus = facts.focus;
  const ended = id === "end";
  const beat = BEATS[Math.min(index, BEATS.length - 1)]!;

  // ---------- The camera ----------
  const phase = id === "part" ? "depot" : id === "repair" && local < DRIVE - 0.4 ? "follow" : id === "monday" || ended ? "lyon" : "focus";
  const view = useMemo((): SceneView => {
    // On a wide screen the panel covers the left: what matters sits right of the middle, and a little low, under its card.
    const shift: [number, number] = wide ? [0.15, 0.1] : [0, 0.06];
    if (phase === "depot") return { around: day.depot, closeness: 0.8, shift };
    if (phase === "follow") return { follow: focus.van, closeness: 0.6, shift: wide ? [0.15, 0] : [0, 0] };
    if (phase === "lyon") return { fit: day.fit, shift: wide ? [0.15, 0] : [0, 0] };
    return { around: [day.focus.lon, day.focus.lat], closeness: 0.84, shift };
  }, [phase, wide, day, focus.van]);
  const lifted = phase === "focus";
  const stops = useMemo(() => day.stops.map((s) => (s.id === focus.id ? { ...s, lifted } : s)), [day.stops, focus.id, lifted]);
  const frame = () => frameAt(exact.current, day);

  // ---------- The card of the moment, standing on what it is about ----------
  let card: ReactNode = null;
  let cardKey = "";
  let pinTo: "focus" | "depot" | null = "focus";
  if (id === "call") [card, cardKey] = [<CallCard key="call" facts={facts} step={step} />, "call"];
  else if (id === "part") [card, cardKey, pinTo] = [<PartCard key="part" facts={facts} step={step} />, "part", "depot"];
  else if (id === "repair" && local >= DRIVE) [card, cardKey] = [<ReportCard key="report" focus={focus} share={(local - DRIVE) / STEP} read={step >= 3} />, "report"];
  else if (id === "price" && local < STEP) [card, cardKey] = [<SentInvoice key="sent" focus={focus} />, "sent"];
  else if (id === "price") [card, cardKey] = [<EngineInvoice key="engine" focus={focus} shown={Math.min(Math.floor((local - STEP) / LINE_EVERY) + 1, day.lineCount + 1)} />, "engine"];
  else if (id === "approve") [card, cardKey] = [<EngineInvoice key="engine" focus={focus} shown={day.lineCount + 1} state={local >= APPROVED ? "approved" : local >= APPROVED - 0.3 ? "pressing" : "draft"} />, "engine"];
  else if (id === "monday") [card, cardKey, pinTo] = [<MondayCard key="monday" facts={facts} turned={waveDoneAt(second, day)} step={step} />, "monday", null];

  const panel = useRef<HTMLElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const stem = useRef<SVGLineElement>(null);
  const amounts = useRef<Map<string, HTMLSpanElement>>(new Map());
  const target = useRef(pinTo);
  useEffect(() => {
    target.current = pinTo;
  });
  const onDrawn = useCallback((pins: Pins) => {
    const at = target.current === "depot" ? pins.point(day.depot, 34) : target.current === "focus" ? pins.stop(focus.id) : null;
    if (at && pin.current && stem.current) {
      const [x, y] = at;
      // Up and to the right of the thing, but always right of the panel, inside the stage and below the header.
      const box = pin.current.parentElement?.getBoundingClientRect();
      const w = pin.current.offsetWidth;
      const h = pin.current.offsetHeight;
      const min = (panel.current?.getBoundingClientRect().right ?? 0) + 20;
      const left = Math.max(Math.min(x + 40, (box?.width ?? Infinity) - w - 20), min);
      const top = Math.max(y - 40 - h, 76);
      pin.current.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      stem.current.setAttribute("x1", x.toFixed(1));
      stem.current.setAttribute("y1", y.toFixed(1));
      stem.current.setAttribute("x2", Math.max(left + 24, Math.min(x + 44, left + w - 24)).toFixed(1));
      stem.current.setAttribute("y2", Math.min(y - 40, top + h - 4).toFixed(1));
    }
    for (const [visitId, label] of amounts.current) {
      const top = pins.stop(visitId);
      if (top) label.style.transform = `translate(${top[0].toFixed(1)}px, ${(top[1] - 10).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }, [day.depot, focus.id]);

  // ---------- Sounds: a tick when a beat starts, success when the office approves ----------
  const heard = useRef({ beat: -1, approved: false });
  useEffect(() => {
    if (!playing) return;
    if (index !== heard.current.beat) {
      heard.current.beat = index;
      if (!ended) sound("tick");
    }
    const approved = id === "approve" && local >= APPROVED;
    if (approved && !heard.current.approved) sound("success");
    heard.current.approved = approved;
  }, [playing, index, id, local, ended]);

  // ---------- Controls ----------
  const toggle = () => {
    if (exact.current >= FILM_LENGTH) seek(0);
    setPlaying(!playing || exact.current >= FILM_LENGTH);
  };
  const replay = () => {
    seek(0);
    setPlaying(true);
  };
  const goTo = (to: number) => {
    if (to >= BEATS.length) {
      seek(FILM_LENGTH);
      setPlaying(false);
    } else seek(STARTS[Math.max(to, 0)]!);
  };

  // The keys read the latest controls without re-attaching the listener.
  const controls = useRef({ toggle, goTo, index, local, ended });
  useEffect(() => {
    controls.current = { toggle, goTo, index, local, ended };
  });
  useEffect(() => {
    if (still) return;
    const keys = (event: KeyboardEvent) => {
      const from = event.target as HTMLElement | null;
      if (from?.closest("input, textarea, select, [contenteditable]")) return;
      const now = controls.current;
      if (event.key === " " && !from?.closest("button, a, summary")) {
        event.preventDefault();
        now.toggle();
      } else if (event.key === "ArrowRight") now.goTo(now.index + 1);
      else if (event.key === "ArrowLeft") now.goTo(now.ended ? BEATS.length - 1 : now.local > 1.5 ? now.index : now.index - 1);
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [still]);

  if (still) return <StillFilm visits={visits} roads={roads} facts={facts} />;

  // Marion's Monday: the amount of each repair still lost stands on it.
  const minute = clockAt(second, day.times);
  const turned = new Set(day.wave.slice(0, waveDoneAt(second, day)));
  const lostHere = id === "monday" ? day.visits.filter((v) => day.wave.includes(v.id) && !turned.has(v.id) && endOf(v) <= minute) : [];
  const said = ended ? [] : lines[beat.id].slice(0, step + 1);

  const player = (
    <div className="flex items-center gap-2">
      <button type="button" onClick={toggle} aria-label={playing ? "Pause" : ended ? "Play again" : "Play"} className="press glass-thin grid size-11 shrink-0 place-items-center rounded-full hover:bg-page">
        <Icon name={playing ? "pause" : ended ? "replay" : "play"} size={20} />
      </button>
      <p className="text-sm text-muted tabular-nums" aria-hidden>{ended ? "The end" : `${Math.ceil(FILM_LENGTH - second)} s left`}</p>
      {!ended && (
        <button type="button" onClick={() => goTo(BEATS.length)} className="press ml-auto inline-flex min-h-11 items-center gap-1.5 rounded-full px-4 font-medium hover:bg-page">
          Skip
          <Icon name="arrow" size={18} />
        </button>
      )}
    </div>
  );

  return (
    <main className="relative isolate h-svh min-h-[32rem] overflow-hidden short:min-h-0 bg-surface">
      <h1 className="sr-only">One breakdown, from the call to the cash: a real job at Brévane, replayed with coldflow.ai</h1>

      <IsoScene
        className={`absolute inset-x-0 top-0 transition-[filter,opacity] duration-1000 ${wide ? "h-full" : "h-[44svh] short:h-full short:w-1/2"} ${ended ? "opacity-60 saturate-50" : ""}`}
        streets={day.streets}
        depots={day.depots}
        stops={stops}
        places={day.places}
        view={view}
        frame={frame}
        moving={playing}
        onDrawn={onDrawn}
        onFail={() => setStill(true)}
      />

      {/* The card stands on the building or the depot, joined to it by a thin stem. */}
      {wide && card && pinTo && (
        <div className="pointer-events-none absolute inset-0 z-10">
          <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <line ref={stem} stroke="var(--color-ink)" strokeOpacity={0.5} strokeWidth={1.5} />
          </svg>
          <div ref={pin} key={cardKey} className="absolute top-0 left-0">{card}</div>
        </div>
      )}
      {wide && card && !pinTo && <div className="pointer-events-none absolute top-24 right-8 z-10">{card}</div>}
      {lostHere.length > 0 && (
        <div aria-hidden className={`pointer-events-none absolute inset-x-0 top-0 z-10 overflow-hidden ${wide ? "h-full" : "h-[44svh] short:h-full short:w-1/2"}`}>
          {lostHere.map((v) => (
            <span key={v.id} ref={(node) => { if (node) amounts.current.set(v.id, node); else amounts.current.delete(v.id); }} className="absolute top-0 left-0 rounded-full bg-page px-2.5 py-1 text-sm font-semibold text-lost tabular-nums shadow-card motion-safe:animate-pop">
              {whole(v.lost)}
            </span>
          ))}
        </div>
      )}

      <div className={`absolute top-3 right-4 z-30 flex items-center gap-2 sm:right-6 ${wide ? "" : "left-4 sm:left-6"}`}>
        {!wide && <span className="mr-auto"><Logo height={24} /></span>}
        <SoundToggle />
        <Link href="/app" className="press glass-thin inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium whitespace-nowrap hover:bg-page sm:px-5">
          Open the app
          <Icon name="arrow" size={18} />
        </Link>
      </div>

      {wide ? (
        <>
          {/* The repair's route, from the call to the cash. The beat being told opens into its log. */}
          <aside ref={panel} aria-label="The repair, step by step" className="glass absolute top-4 bottom-4 left-4 z-20 flex w-[23rem] flex-col rounded-card p-5 xl:w-[27rem]">
            <Logo height={26} />
            <p className="mt-4 text-2xl font-medium tracking-tight text-balance">One breakdown, from the call to the cash.</p>
            <div className="mt-2"><Tag icon="doc">A real job · {focus.city}, 27 July 2026</Tag></div>
            <ol className="mt-4 flex min-h-0 flex-1 flex-col overflow-hidden">
              {BEATS.map((b, i) => {
                const state = ended || i < index ? "done" : i === index ? "now" : "next";
                return (
                  <li key={b.id} className="relative pb-1 pl-10">
                    {i < BEATS.length - 1 && <span aria-hidden className={`absolute top-8 -bottom-1.5 left-[11px] w-1.5 rounded-full ${state === "done" ? "bg-live" : "bg-live/20"}`} />}
                    <button type="button" onClick={() => goTo(i)} aria-current={state === "now" ? "step" : undefined} aria-label={`Step ${i + 1} of ${BEATS.length}: ${b.name}`} className="press flex min-h-10 w-full items-center rounded-full text-left hover:bg-page/70">
                      <span className={`absolute left-0 grid size-7 place-items-center rounded-full border-2 text-sm font-semibold ${state === "done" ? "border-live bg-live text-on-ink" : state === "now" ? "border-live bg-page text-live" : "border-live/30 bg-page text-muted"}`}>
                        {state === "done" ? <Icon name="check" size={16} className="stroke-[2.5]" /> : i + 1}
                      </span>
                      <span className={state === "now" ? "text-xl font-medium tracking-tight" : state === "next" ? "text-base text-muted" : "text-base"}>{b.name}</span>
                    </button>
                    {state === "now" && (
                      <div aria-live="polite" className="flex flex-col gap-1 pt-1 pb-2">
                        {said.map((line, n) => <LogLine key={n} line={line} current={n === step} />)}
                      </div>
                    )}
                  </li>
                );
              })}
            </ol>
            <div className="pt-3">{player}</div>
          </aside>
          {ended ? (
            <div className="absolute inset-y-0 right-0 left-[25rem] z-20 grid place-items-center p-6 xl:left-[29rem]">
              <div className="glass rounded-card p-8"><End facts={facts} onReplay={replay} /></div>
            </div>
          ) : (
            <p className="absolute right-6 bottom-3 left-[25rem] z-10 text-right text-sm text-pretty text-muted xl:left-[29rem]">{HONESTY}</p>
          )}
        </>
      ) : (
        <section aria-label="The repair, step by step" className="glass absolute inset-x-0 top-[40svh] bottom-0 z-20 flex flex-col gap-3 overflow-y-auto overscroll-contain rounded-t-card small:top-[35svh] small:gap-2 small:pt-3 short:top-14 short:left-1/2 short:gap-1 short:pt-2 short:pb-1 px-4 pt-4 pb-3 sm:px-8">
          {ended ? (
            <div className="flex flex-1 flex-col items-center justify-center gap-4">
              <End facts={facts} onReplay={replay} />
              <p className="max-w-xl text-center text-sm text-muted">{HONESTY}</p>
            </div>
          ) : (
            <>
              <div className="flex items-baseline justify-between gap-3">
                <p className="text-2xl font-medium tracking-tight">{beat.name}</p>
                <p className="shrink-0 text-sm text-muted">{index + 1} of {BEATS.length}</p>
              </div>
              <ol className="relative flex items-center justify-between">
                <span aria-hidden className="absolute inset-x-5 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-live/20" />
                <span aria-hidden className="absolute left-5 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-live transition-[width] duration-500" style={{ width: `calc((100% - 2.5rem) * ${index / (BEATS.length - 1)})` }} />
                {BEATS.map((b, i) => (
                  <li key={b.id} className="relative">
                    <button type="button" onClick={() => goTo(i)} aria-current={i === index ? "step" : undefined} aria-label={`Step ${i + 1} of ${BEATS.length}: ${b.name}`} className="press grid size-10 place-items-center rounded-full">
                      <span className={`grid size-6 place-items-center rounded-full border-2 text-xs font-semibold ${i < index ? "border-live bg-live text-on-ink" : i === index ? "border-live bg-page text-live" : "border-live/30 bg-page text-muted"}`}>
                        {i < index ? <Icon name="check" size={14} className="stroke-[2.5]" /> : i + 1}
                      </span>
                    </button>
                  </li>
                ))}
              </ol>
              <div aria-live="polite" className="flex shrink-0 grow flex-col gap-3">
                {said.slice(-1).map((line) => <LogLine key={`${beat.id}${step}`} line={line} current quote />)}
                {card && <div className="hidden justify-center [@media(min-height:960px)]:flex">{card}</div>}
              </div>
              {player}
              <p className="text-sm text-muted small:text-xs short:text-xs">{HONESTY}</p>
            </>
          )}
        </section>
      )}
    </main>
  );
}
