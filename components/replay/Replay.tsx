"use client";

import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from "react";
import { Button } from "@/components/ui/Button";
import { Logo } from "@/components/Logo";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";
import { clockText, CLOSES, endOf, makeFilm, makeVans, momentAt, OPENS, type Caption, type Moment, type Roads, type Version } from "@/lib/replay/timeline";
import type { Branch } from "@/lib/types";
import { Counters } from "./Counters";
import { MapPanel } from "./MapPanel";
import { useFilm } from "./use-film";
import { VisitPanel } from "./VisitPanel";

const BRANCHES: Branch[] = ["Paris", "Lyon"];
/** The film starts on the flat map rather than making anyone wait for the full one. */
const PATIENCE = 2500;

const REDUCED = "(prefers-reduced-motion: reduce)";
const watchReduced = (tell: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};
const canDraw = () => document.createElement("canvas").getContext("webgl2") !== null;

const scrollToApp = () => document.getElementById("app")?.scrollIntoView({ behavior: "smooth" });

export function Replay({ visits, roads, moments }: { visits: ReplayVisit[]; roads: Roads; moments: Moment[] }) {
  const film = useMemo(() => makeFilm(moments), [moments]);
  const byBranch = useMemo(() => {
    const vans = makeVans(visits, roads);
    return BRANCHES.map((branch) => ({ branch, visits: visits.filter((v) => v.branch === branch), vans: vans.filter((v) => v.branch === branch) }));
  }, [visits, roads]);
  const vanCount = byBranch.reduce((sum, b) => sum + b.vans.length, 0);

  const reduced = useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false);
  const [asked, setAsked] = useState(false);
  const still = reduced && !asked;

  const [live, setLive] = useState(false);
  const [ready, setReady] = useState(0);
  const [started, setStarted] = useState(false);
  const [chosen, setChosen] = useState<Version | null>(null);
  const [picked, setPicked] = useState<string | null>(null);

  const goFlat = useCallback(() => setLive(false), []);
  const oneReady = useCallback(() => setReady((n) => n + 1), []);
  // Only carry on to the app for someone who is still watching the film.
  const onEnd = useCallback(() => window.scrollY < 40 && scrollToApp(), []);
  const { clock, second, minute, playing, setPlaying, goTo, restart } = useFilm(film, { watchSpeed: live && ready >= 2, onEnd, onSlow: goFlat });

  useEffect(() => {
    // Only known in the browser, so decided after the first image.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLive(!reduced && canDraw());
  }, [reduced]);

  const waiting = live && ready < 2;
  useEffect(() => {
    if (still || started) return;
    const start = () => {
      setStarted(true);
      setPlaying(true);
    };
    const timer = setTimeout(start, waiting ? PATIENCE : 400);
    return () => clearTimeout(timer);
  }, [still, started, waiting, setPlaying]);

  const shown = still ? CLOSES : minute;
  const version = chosen ?? (still ? "happened" : film.versionAt(second));
  const atEnd = shown >= CLOSES;
  const moment = momentAt(moments, shown);
  const focusId = !still && !atEnd && moment && Math.abs(moment.at - shown) < 0.5 ? moment.visitId : null;

  const totals = useMemo(() => {
    const finished = visits.filter((v) => endOf(v) <= shown);
    const sum = (amount: (v: ReplayVisit) => number) => finished.reduce((total, v) => total + amount(v), 0);
    return { lost: sum((v) => v.lost), billed: { happened: sum((v) => v.invoiced ?? 0), coldflow: sum((v) => v.engine) } };
  }, [visits, shown]);

  const total = euros(Math.round(totals.lost));
  const ending: Record<Version, Caption> = {
    happened: { title: `${total} of finished work, never billed.`, text: "In one day. Every euro of it in Lyon, where reports are still on paper." },
    coldflow: { title: "The same reports. Every repair billed.", text: "Nobody hired, nobody retyping paper slips." },
  };
  const opening: Caption = { title: "A real day at Brévane.", text: `${vanCount} vans leave to repair fridges and kitchens in Paris and Lyon. Watch what reaches an invoice.` };
  const caption = atEnd ? ending[version] : (moment?.[version] ?? opening);

  const pick = (visitId: string) => {
    setPlaying(false);
    setPicked(visitId);
  };
  const play = () => {
    setPicked(null);
    if (still) setAsked(true);
    if (atEnd) restart();
    else setPlaying(!playing);
  };

  return (
    <section aria-label="27 July 2026, replayed" className={`flex flex-col gap-3 px-4 pt-3 pb-3 sm:gap-4 sm:px-8 sm:pt-5 ${still ? "min-h-svh" : "h-svh min-h-[42rem]"}`}>
      <header className="flex min-h-11 items-center justify-between gap-4">
        <Logo height={26} />
        <a href="#app" className="inline-flex min-h-11 items-center rounded-card border border-line px-4 font-medium transition-colors duration-150 hover:border-muted">Skip to the app</a>
      </header>

      <div className="grid gap-x-10 gap-y-3 min-[900px]:grid-cols-[minmax(0,1fr)_24rem] min-[900px]:items-center xl:grid-cols-[minmax(0,1fr)_27rem]">
        <div key={`${caption.title}${version}`} className="flex min-h-26 flex-col justify-center gap-1 motion-safe:animate-caption sm:min-h-32 sm:gap-2">
          <h1 className="text-2xl font-medium tracking-tight text-balance sm:text-4xl xl:text-5xl">{caption.title}</h1>
          <p className="max-w-2xl text-base text-pretty text-muted sm:text-lg">{caption.text}</p>
        </div>
        <Counters billed={totals.billed} lost={totals.lost} version={version} onChoose={setChosen} />
      </div>

      <div className={`grid min-h-0 gap-2 sm:gap-3 md:grid-cols-2 ${still ? "auto-rows-[18rem] sm:auto-rows-[26rem]" : "flex-1 grid-rows-2 md:grid-rows-1"}`}>
        {byBranch.map(({ branch, visits: own, vans }) => {
          const visit = own.find((v) => v.id === picked);
          return (
            <div key={branch} className="relative grid min-h-0">
              <MapPanel branch={branch} visits={own} vans={vans} clock={clock} minute={Math.floor(shown)} version={version} focus={own.find((v) => v.id === focusId) ?? null} onPick={pick} live={live} onReady={oneReady} onFail={goFlat} />
              {visit && <VisitPanel visit={visit} onClose={() => setPicked(null)} />}
            </div>
          );
        })}
      </div>

      {still && (
        <ol className="grid gap-x-10 gap-y-6 py-4 md:grid-cols-2 lg:grid-cols-3">
          {moments.map((m) => (
            <li key={m.visitId} className="border-t border-line pt-4">
              <h2 className="text-xl font-medium tracking-tight">{m[version].title}</h2>
              <p className="mt-1 text-muted">{m[version].text}</p>
            </li>
          ))}
        </ol>
      )}

      <div className="flex items-center gap-3 sm:gap-5">
        <Button onClick={play} className="min-h-12 w-28 shrink-0 px-0 text-base sm:min-h-12">{still ? "Play" : playing ? "Pause" : atEnd ? "Replay" : "Play"}</Button>
        {!still && <p className="w-16 shrink-0 text-2xl font-medium tracking-tight tabular-nums sm:w-20 sm:text-3xl">{clockText(shown)}</p>}
        {!still && (
          <div className="relative flex min-h-11 flex-1 items-center">
            {moments.map((m) => (
              <span key={m.visitId} aria-hidden className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-muted/50" style={{ left: `calc(10px + (100% - 20px) * ${(m.at - OPENS) / (CLOSES - OPENS)})` }} />
            ))}
            <input
              type="range" min={OPENS} max={CLOSES} step={1} value={Math.floor(shown)}
              aria-label="Time of the day" aria-valuetext={clockText(shown)}
              onChange={(event) => { setPicked(null); goTo(snap(Number(event.target.value), moments)); }}
              className="clock-slider relative w-full"
              style={{ "--done": `${((shown - OPENS) / (CLOSES - OPENS)) * 100}%` } as React.CSSProperties}
            />
          </div>
        )}
      </div>

      <p className="text-xs text-muted sm:text-sm">
        A real day, replayed from Brévane’s data. The right side is calculated. <span className="max-sm:hidden">Positions and roads are approximate. Paper slips carry no time, so Lyon’s visits are spread over the day, in order. </span>
        <span className="whitespace-nowrap">Map © <a className="underline underline-offset-2" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a className="underline underline-offset-2" href="https://openmaptiles.org/">OpenMapTiles</a></span>
      </p>
    </section>
  );
}

/** Letting go next to a moment lands on it. */
const snap = (minute: number, moments: Moment[]) => moments.find((m) => Math.abs(m.at - minute) <= 4)?.at ?? minute;
