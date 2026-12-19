"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, useSyncExternalStore, type CSSProperties } from "react";
import { OpenTheApp } from "@/components/Entrance";
import { Logo } from "@/components/Logo";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Light } from "@/components/ui/Light";
import { SoundToggle } from "@/components/ui/Sounds";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";
import { clockText, CLOSES, endOf, makeFilm, makeVans, momentAt, OPENS, type Caption, type Moment, type Roads, type Version } from "@/lib/replay/timeline";
import { play as sound } from "@/lib/sound";
import type { Branch } from "@/lib/types";
import { MapPanel, SIDES } from "./MapPanel";
import { useFilm } from "./use-film";
import { VisitPanel } from "./VisitPanel";

const BRANCHES: Branch[] = ["Lyon", "Paris"];
const CITIES = BRANCHES.map((value) => ({ value, text: value }));
const VERSIONS: Version[] = ["happened", "coldflow"];
/** How each side takes its reports: the difference that explains the day. */
const NOTES: Record<Version, Record<Branch, string>> = {
  happened: { Paris: "reports on a phone", Lyon: "reports on paper" },
  coldflow: { Paris: "the same reports", Lyon: "the same reports" },
};
/** Share of a moment spent on today's version, when the story does not say. */
const TURN = 0.55;

const REDUCED = "(prefers-reduced-motion: reduce)";
const watchReduced = (tell: () => void) => {
  const query = window.matchMedia(REDUCED);
  query.addEventListener("change", tell);
  return () => query.removeEventListener("change", tell);
};
const canDraw = () => document.createElement("canvas").getContext("webgl2") !== null;

const whole = (amount: number) => euros(Math.round(amount));
const scrollToTheEnd = () => document.getElementById("after")?.scrollIntoView({ behavior: "smooth" });

export function Replay({ visits, roads, moments }: { visits: ReplayVisit[]; roads: Roads; moments: Moment[] }) {
  const router = useRouter();
  const film = useMemo(() => makeFilm(moments), [moments]);
  const byBranch = useMemo(() => {
    const vans = makeVans(visits, roads);
    const of = (branch: Branch) => ({ visits: visits.filter((v) => v.branch === branch), vans: vans.filter((v) => v.branch === branch) });
    return { Paris: of("Paris"), Lyon: of("Lyon"), vanCount: vans.length };
  }, [visits, roads]);

  const reduced = useSyncExternalStore(watchReduced, () => window.matchMedia(REDUCED).matches, () => false);
  const [asked, setAsked] = useState(false);
  const still = reduced && !asked;

  const [live, setLive] = useState(false);
  const [drawn, setDrawn] = useState<{ branch: Branch; maps: number }>({ branch: "Lyon", maps: 0 });
  const [started, setStarted] = useState(false);
  const [picked, setPicked] = useState<string | null>(null);
  /** The visitor's own city, kept until the story moves to another one. */
  const [own, setOwn] = useState<{ branch: Branch; during: Branch } | null>(null);

  const goFlat = useCallback(() => setLive(false), []);
  // Only carry on to the end for someone who is still watching the film.
  const onEnd = useCallback(() => {
    sound("success");
    if (window.scrollY < 40) scrollToTheEnd();
  }, []);

  const shownAt = (minute: number) => (still ? CLOSES : minute);
  const storyBranch = (minute: number): Branch => (moments.find((m) => m.at >= minute) ?? moments.at(-1))?.branch ?? "Lyon";

  const { clock, second, minute, playing, setPlaying, goTo, restart } = useFilm(film, { watchSpeed: live && drawn.maps >= 2, onEnd, onSlow: goFlat });

  const shown = shownAt(minute);
  const told = storyBranch(shown);
  const branch = own?.during === told ? own.branch : told;
  const city = byBranch[branch];

  useEffect(() => {
    // Only known in the browser, so decided after the first image.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setLive(!reduced && canDraw());
  }, [reduced]);
  // The maps are rebuilt when the city changes: start counting again.
  if (drawn.branch !== branch) setDrawn({ branch, maps: 0 });
  const oneDrawn = useCallback(() => setDrawn((d) => ({ branch: d.branch, maps: d.maps + 1 })), []);

  const opening = !started && !still;
  const atEnd = shown >= CLOSES;
  const finished = second >= film.length;
  const moment = momentAt(moments, shown);
  const focusId = !still && !atEnd && moment && Math.abs(moment.at - shown) < 0.5 ? moment.visitId : null;
  const focus = city.visits.find((v) => v.id === focusId) ?? null;
  const momentVisit = moment && !atEnd ? (visits.find((v) => v.id === moment.visitId) ?? null) : null;

  /** The side the caption speaks about: each moment is told as it went, then with coldflow.ai. */
  const side: Version = still
    ? "happened"
    : atEnd
      ? film.versionAt(second)
      : moment && second >= film.secondAt(moment.at) + (moment.turnsAfter ?? moment.hold * TURN)
        ? "coldflow"
        : "happened";

  const totals = useMemo(() => {
    const done = visits.filter((v) => endOf(v) <= shown);
    const sum = (amount: (v: ReplayVisit) => number) => done.reduce((total, v) => total + amount(v), 0);
    return { any: done.length > 0, lost: sum((v) => v.lost), billed: { happened: sum((v) => v.invoiced ?? 0), coldflow: sum((v) => v.engine) } };
  }, [visits, shown]);

  const ending: Record<Version, Caption> = {
    happened: { title: `${whole(totals.lost)} of finished work, never billed.`, text: "In one day. Every euro of it in Lyon, where reports are still on paper." },
    coldflow: { title: "The same reports. Every repair billed.", text: "Nobody hired, nobody retyping paper slips." },
  };
  const first: Caption = { title: "08:00. The vans leave.", text: `${byBranch.vanCount} vans, ${visits.length} repairs in Paris and Lyon. Watch what reaches an invoice.` };
  const caption = atEnd ? ending[side] : (moment?.[side] ?? first);

  // What reaches an invoice: of this repair while a moment is told, of the whole day otherwise.
  const due = momentVisit ? momentVisit.engine : totals.billed.coldflow;
  const got = side === "coldflow" ? due : momentVisit ? Math.min(momentVisit.invoiced ?? 0, due) : Math.min(totals.billed.happened, due);
  const reached = due > 0 ? got / due : 0;

  const heard = useRef<string | null>(null);
  useEffect(() => {
    const key = moment && !atEnd ? `${moment.visitId}:${side}` : null;
    if (key === heard.current) return;
    heard.current = key;
    if (key && playing) sound(side === "coldflow" ? "toggle" : "tick");
  }, [moment, side, atEnd, playing]);

  const pick = (visitId: string) => {
    if (opening) return;
    setPlaying(false);
    setPicked(visitId);
  };
  const start = () => {
    router.prefetch("/app");
    setStarted(true);
    setPicked(null);
    if (still) setAsked(true);
    if (finished) restart();
    else setPlaying(true);
  };
  const toggle = () => {
    if (!started || still || finished) return start();
    setPicked(null);
    setPlaying(!playing);
  };

  const visit = city.visits.find((v) => v.id === picked);
  const action = still ? "Play the day" : playing ? "Pause" : finished ? "Play again" : "Play";

  return (
    <section aria-label="27 July 2026, replayed" className={`relative isolate flex flex-col gap-2 px-3 pt-1 pb-3 sm:gap-3 sm:px-6 ${still ? "min-h-svh" : "h-svh min-h-[46rem]"}`}>
      <header className="flex min-h-14 items-center justify-between gap-3 px-1 sm:min-h-16">
        <Logo height={26} />
        <div className="flex items-center gap-2">
          <SoundToggle />
          <Link href="/app" className="press glass-thin inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium whitespace-nowrap hover:bg-page sm:px-5">
            Open the app
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      </header>

      {!opening && <h1 className="sr-only">27 July 2026 at Brévane: the day as it went, next to the same day with coldflow.ai</h1>}

      <div className="relative flex min-h-0 flex-1 flex-col">
        {/* The one light of the screen: coral under today, green under coldflow.ai. */}
        <Light still level={side === "coldflow" ? 1 : 0} className={`inset-x-[4%] -bottom-4 h-64 transition-opacity duration-700 ${opening ? "opacity-0" : ""}`} />

        <div key={branch} className={`relative grid min-h-0 gap-2 motion-safe:animate-fade sm:gap-3 md:grid-cols-2 ${still ? "auto-rows-[18rem] sm:auto-rows-[26rem]" : "flex-1 grid-rows-2 md:grid-rows-1"}`}>
          {VERSIONS.map((version) => {
            const lost = version === "happened" ? totals.lost : 0;
            return (
              <MapPanel key={version} version={version} told={!opening && side === version} veiled={opening} note={NOTES[version][branch]} visits={city.visits} vans={city.vans} clock={clock} minute={Math.floor(shown)} focus={focus} onPick={pick} live={live} onReady={oneDrawn} onFail={goFlat}>
                <p className={`flex flex-col items-end text-right transition-opacity duration-500 sm:items-start sm:text-left ${opening ? "opacity-0" : "opacity-100"}`}>
                  <span className={`figure text-4xl sm:text-6xl xl:text-7xl ${lost > 0 ? "text-alert" : "text-ink"}`}>{whole(lost)}</span>
                  <span className="mt-1 flex items-center gap-1.5 text-sm text-ink sm:text-base">
                    {version === "coldflow" && totals.any && (
                      <span className="grid size-5 place-items-center rounded-full bg-glow-high">
                        <Icon name="check" size={14} className="stroke-2" />
                      </span>
                    )}
                    never billed
                  </span>
                  <span className="text-sm text-muted tabular-nums sm:text-base">{whole(totals.billed[version])} billed</span>
                </p>
              </MapPanel>
            );
          })}
        </div>

        {/* One floating panel: what is being told, and the film's controls. It keeps its place while the opening is shown. */}
        <div className={`glass relative z-10 mx-auto flex w-[min(100%-0.5rem,48rem)] flex-col gap-3 rounded-card p-4 sm:gap-4 sm:p-6 ${still ? "mt-3" : "-mt-6 sm:-mt-20"} ${opening ? "invisible" : "motion-safe:animate-rise"}`} aria-hidden={opening}>
          <div className="flex items-center justify-between gap-3">
            <p className="flex min-w-0 items-center gap-2.5 text-base">
              <span aria-hidden className={`size-3 shrink-0 rounded-full ring-1 ring-ink/25 transition-colors duration-500 ${side === "coldflow" ? "bg-glow-high" : "bg-glow-low"}`} />
              <span className="truncate font-medium">{SIDES[side]}</span>
              {momentVisit && <span className="truncate text-muted max-sm:hidden">· {momentVisit.city}</span>}
            </p>
            <Choice label="City on the maps" options={CITIES} value={branch} onChange={(value) => { setPicked(null); setOwn({ branch: value, during: told }); }} />
          </div>

          <div aria-live="polite" key={`${caption.title}${side}`} className="flex min-h-28 flex-col justify-center gap-1 motion-safe:animate-caption sm:min-h-24">
            <p className="text-xl font-medium tracking-tight text-balance sm:text-3xl">{caption.title}</p>
            <p className="text-base text-pretty text-muted">{caption.text}</p>
          </div>

          {finished && !still ? (
            <OpenTheApp className="w-full" />
          ) : (
            <div className="flex items-center gap-3">
              <div aria-hidden className="level min-w-0 flex-1" style={{ "--level": reached, height: "0.625rem" } as CSSProperties} />
              <p className="shrink-0 text-sm tabular-nums sm:text-base">
                {due > 0 ? (
                  <>
                    <span className="font-medium">{whole(got)}</span> <span className="text-muted">of {whole(due)} billed{momentVisit ? ", this repair" : ""}</span>
                  </>
                ) : (
                  <span className="text-muted">Nothing to bill yet</span>
                )}
              </p>
            </div>
          )}

          <div className="flex items-center gap-3 sm:gap-4">
            <button type="button" onClick={toggle} data-sound="press" aria-label={action} className="press grid size-14 shrink-0 place-items-center rounded-full bg-ink text-on-ink shadow-[inset_0_1px_0_rgb(255_255_255/0.18),0_14px_28px_-14px_rgb(11_20_24/0.55)] hover:bg-ink/88">
              <Icon name={still || !playing ? (finished && !still ? "replay" : "play") : "pause"} className={still || (!playing && !finished) ? "translate-x-0.5 fill-current" : ""} />
            </button>
            {still ? (
              <p className="text-base text-muted">The day is shown at 18:00. Play it to watch it happen.</p>
            ) : (
              <>
                <p className="figure w-18 shrink-0 text-3xl sm:w-24 sm:text-4xl">{clockText(shown)}</p>
                <div className="relative flex min-h-11 flex-1 items-center">
                  {moments.map((m) => (
                    <span key={m.visitId} aria-hidden className="pointer-events-none absolute top-1/2 h-4 w-0.5 -translate-y-1/2 rounded-full bg-muted/50" style={{ left: `calc(11px + (100% - 22px) * ${(m.at - OPENS) / (CLOSES - OPENS)})` }} />
                  ))}
                  <input
                    type="range" min={OPENS} max={CLOSES} step={1} value={Math.floor(shown)} data-sound="none"
                    aria-label="Time of the day" aria-valuetext={clockText(shown)}
                    onChange={(event) => { setPicked(null); goTo(snap(Number(event.target.value), moments)); }}
                    className="clock-slider relative w-full"
                    style={{ "--done": `${((shown - OPENS) / (CLOSES - OPENS)) * 100}%` } as CSSProperties}
                  />
                </div>
              </>
            )}
          </div>
        </div>

        {visit && <VisitPanel visit={visit} onClose={() => setPicked(null)} />}

        {opening && (
          <div className="absolute inset-0 z-20 grid place-items-center bg-[radial-gradient(closest-side,rgb(255_255_255/0.97)_42%,rgb(255_255_255/0.72)_70%,rgb(255_255_255/0)_100%)]">
            <div className="stagger flex max-w-2xl flex-col items-center gap-5 px-5 text-center sm:gap-7">
              <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-6xl">One real day at Brévane.</h1>
              <p className="max-w-md text-lg text-pretty text-muted sm:text-xl">
                <span className="md:hidden">Above, the day as it went. Below, the same day with coldflow.ai.</span>
                <span className="max-md:hidden">On the left, the day as it went. On the right, the same day with coldflow.ai.</span>
              </p>
              <button type="button" onClick={start} data-sound="whoosh" aria-label="Play the day" className="press group relative grid size-40 place-items-center rounded-full sm:size-48">
                <Light still className="inset-[-30%] motion-safe:animate-breathe" />
                <span aria-hidden className="glass absolute inset-0 rounded-full" />
                <span aria-hidden className="absolute inset-0 rounded-full border border-ink/25 motion-safe:animate-ring" />
                <span className="relative grid size-24 place-items-center rounded-full bg-ink text-on-ink shadow-float transition-transform duration-300 group-hover:scale-106 sm:size-28">
                  <Icon name="play" size={44} className="translate-x-1 fill-current" />
                </span>
              </button>
              <p className="text-base text-muted">Play · 27 July 2026, in about a minute</p>
            </div>
          </div>
        )}
      </div>

      {still && (
        <ol className="grid gap-x-10 gap-y-6 py-4 md:grid-cols-2 lg:grid-cols-3">
          {moments.map((m) => (
            <li key={m.visitId} className="border-t border-line pt-4">
              <h2 className="text-xl font-medium tracking-tight">{m.happened.title}</h2>
              <p className="mt-1 text-muted">{m.happened.text}</p>
              <p className="mt-2">
                <span className="text-muted">With coldflow.ai: </span>
                {m.coldflow.title}
              </p>
            </li>
          ))}
        </ol>
      )}

      <p className="px-1 text-xs text-muted sm:text-sm">
        A real day, replayed from Brévane’s data. The right side is calculated. <span className="max-sm:hidden">Positions and roads are approximate. Paper slips carry no time, so Lyon’s visits are spread over the day, in order. </span>
        <span className="whitespace-nowrap">Map © <a className="underline underline-offset-2" href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>, <a className="underline underline-offset-2" href="https://openmaptiles.org/">OpenMapTiles</a></span>
      </p>
    </section>
  );
}

/** Letting go next to a moment lands on it. */
const snap = (minute: number, moments: Moment[]) => moments.find((m) => Math.abs(m.at - minute) <= 4)?.at ?? minute;
