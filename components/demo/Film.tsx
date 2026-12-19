"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { Logo } from "@/components/Logo";
import { IsoScene, type Pins, type SceneView } from "@/components/scene/IsoScene";
import { Icon } from "@/components/ui/Icon";
import { Light } from "@/components/ui/Light";
import { SoundToggle } from "@/components/ui/Sounds";
import { Tag } from "@/components/ui/Tag";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";
import { CHAPTERS, DAY_RUNS, DRIVE, FILM_LENGTH, PHONE, STARTS } from "@/lib/replay/film";
import type { FilmFacts } from "@/lib/replay/story";
import { clockText, endOf, type Roads } from "@/lib/replay/timeline";
import { play as sound } from "@/lib/sound";
import { EngineInvoice, Phone, SentInvoice, Slip } from "./cards";
import { frameAt, LINE_EVERY, placeAt, prepareDay, SLIP, totalAt, TURNS_LOST } from "./day";
import { End, HONESTY } from "./End";
import { StillFilm } from "./StillFilm";
import { usePlayer } from "./use-player";
import { VisitSheet } from "./VisitSheet";

const whole = (amount: number) => euros(Math.round(amount));
const between = (from: number, to: number, share: number) => from + (to - from) * Math.min(Math.max(share, 0), 1);

const canFilm = () => {
  if (document.documentElement.classList.contains("lite")) return false;
  if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return false;
  try {
    return document.createElement("canvas").getContext("webgl2") !== null;
  } catch {
    return false;
  }
};

interface Words {
  title: ReactNode;
  text: ReactNode;
}

/** The home page: one van, one repair, told twice, then the whole day. */
export function Film({ visits, roads, facts }: { visits: ReplayVisit[]; roads: Roads; facts: FilmFacts }) {
  const router = useRouter();
  const day = useMemo(() => prepareDay(visits, roads, facts), [visits, roads, facts]);
  const { exact, second, playing, setPlaying, seek } = usePlayer(FILM_LENGTH);
  const [started, setStarted] = useState(false);
  const [still, setStill] = useState(false);
  const [wide, setWide] = useState(true);
  const [picked, setPicked] = useState<string | null>(null);
  const opening = !started;

  useEffect(() => {
    // Only known in the browser, so decided after the first image.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (!canFilm()) setStill(true);
    const query = window.matchMedia("(min-width: 768px)");
    const tell = () => setWide(query.matches);
    tell();
    query.addEventListener("change", tell);
    return () => query.removeEventListener("change", tell);
  }, []);

  const { moment, minute, city } = placeAt(second, day);
  const { id, local, index } = moment;
  const focus = facts.focus;
  const ended = id === "end";

  // ---------- The camera ----------
  const phase = opening ? "opening" : id === "repair" && local < DRIVE - 0.4 ? "follow" : ["repair", "happened", "coldflow"].includes(id) ? "focus" : city === "Paris" ? "paris" : "lyon";
  const view = useMemo((): SceneView => {
    const up: [number, number] = wide ? [0, -0.1] : [0, 0];
    if (phase === "follow") return { follow: focus.van, closeness: 0.6, shift: up };
    if (phase === "focus") return { around: [day.focus.lon, day.focus.lat], closeness: 0.84, shift: wide ? [-0.12, -0.02] : [-0.1, -0.1] };
    if (phase === "paris") return { fit: day.fit.Paris, shift: up };
    return { fit: day.fit.Lyon, shift: up };
  }, [phase, wide, day, focus.van]);
  const lifted = phase === "focus";
  const stops = useMemo(() => day.stops.map((s) => (s.id === focus.id ? { ...s, lifted } : s)), [day.stops, focus.id, lifted]);
  const frame = () => frameAt(exact.current, day, !started);

  // ---------- Cards pinned to the building, and amounts standing on lost stops ----------
  const pin = useRef<HTMLDivElement>(null);
  const stem = useRef<SVGLineElement>(null);
  const amounts = useRef<Map<string, HTMLSpanElement>>(new Map());
  const showAmounts = id === "day" && local < DAY_RUNS;
  const onDrawn = useCallback((pins: Pins) => {
    const roof = pins.stop(focus.id);
    if (roof && pin.current && stem.current) {
      const [x, y] = roof;
      // Up and to the right of the roof, but always inside the stage and below the header.
      const box = pin.current.parentElement?.getBoundingClientRect();
      const w = pin.current.offsetWidth;
      const h = pin.current.offsetHeight;
      const left = Math.min(x + 44, (box?.width ?? Infinity) - w - 20);
      const top = Math.max(y - 36 - h, 76);
      pin.current.style.transform = `translate(${left.toFixed(1)}px, ${top.toFixed(1)}px)`;
      const toX = Math.max(left + 4, Math.min(x + 48, left + w - 4));
      stem.current.setAttribute("x1", x.toFixed(1));
      stem.current.setAttribute("y1", y.toFixed(1));
      stem.current.setAttribute("x2", toX.toFixed(1));
      stem.current.setAttribute("y2", Math.min(y - 40, top + h - 4).toFixed(1));
    }
    for (const [visitId, label] of amounts.current) {
      const top = pins.stop(visitId);
      if (top) label.style.transform = `translate(${top[0].toFixed(1)}px, ${(top[1] - 10).toFixed(1)}px) translate(-50%, -100%)`;
    }
  }, [focus.id]);

  // ---------- Sounds: a tick when a chapter starts, success on the full invoice ----------
  const heard = useRef({ chapter: -1, total: false });
  useEffect(() => {
    if (!playing) return;
    if (index !== heard.current.chapter) {
      heard.current.chapter = index;
      if (!ended) sound("tick");
    }
    const total = id === "coldflow" && local >= totalAt(day.lineCount);
    if (total && !heard.current.total) sound("success");
    heard.current.total = total;
  }, [playing, index, id, local, ended, day.lineCount]);

  // ---------- Controls ----------
  const start = () => {
    router.prefetch("/app");
    setPicked(null);
    setStarted(true);
    if (exact.current >= FILM_LENGTH) seek(0);
    setPlaying(true);
  };
  const toggle = () => {
    if (!started || exact.current >= FILM_LENGTH) return start();
    setPicked(null);
    setPlaying(!playing);
  };
  const goTo = (chapter: number) => {
    setStarted(true);
    setPicked(null);
    seek(chapter >= CHAPTERS.length ? FILM_LENGTH : STARTS[Math.max(chapter, 0)]!);
  };

  // The keys read the latest controls without re-attaching the listener.
  const controls = useRef({ toggle, goTo, index, local, ended });
  useEffect(() => {
    controls.current = { toggle, goTo, index, local, ended };
  });
  useEffect(() => {
    if (still) return;
    const keys = (event: KeyboardEvent) => {
      const target = event.target as HTMLElement | null;
      if (target?.closest("input, textarea, select, [contenteditable]")) return;
      const now = controls.current;
      if (event.key === " " && !target?.closest("button, a")) {
        event.preventDefault();
        now.toggle();
      } else if (event.key === "ArrowRight") now.goTo(now.index + 1);
      else if (event.key === "ArrowLeft") now.goTo(now.ended ? CHAPTERS.length - 1 : now.local > 1.5 ? now.index : now.index - 1);
    };
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  }, [still]);

  if (still) return <StillFilm visits={visits} roads={roads} facts={facts} />;

  // ---------- What the screen says ----------
  const lyonLost = day.visits.filter((v) => v.branch === "Lyon" && endOf(v) <= minute).reduce((sum, v) => sum + v.lost, 0);
  const waveLeft = id === "wave" ? day.visits.filter((v) => day.wave.indexOf(v.id) >= Math.floor(moment.share * (day.wave.length + 1))).reduce((sum, v) => sum + v.lost, 0) : 0;
  const words: Words = {
    leave: { title: `${clockText(minute)}. ${facts.lyon.vans} vans leave Vénissieux.`, text: `${facts.lyon.visits} visits today in Lyon, written on paper slips.` },
    repair: local < DRIVE
      ? { title: `${focus.city}. A compressor has died.`, text: `Van ${focus.van} is on its way to ${focus.customer}.` }
      : { title: "The technician fits a new one. Machine running.", text: `${clockText(minute)}. The repair takes ${day.focus.durationMin} minutes.` },
    happened: { title: "The part is on the slip. Nobody typed it on the invoice.", text: "In Lyon, reports are written on paper and typed again at the office." },
    coldflow: { title: "The technician says what they fitted. The code prices it. The office approves.", text: "Nothing is retyped. Nothing leaves before a person says yes." },
    day: local < DAY_RUNS
      ? { title: "Finished work never billed, in one day.", text: `${clockText(minute)}. Every repair of the day in Lyon, as it went.` }
      : { title: `Paris reports on a phone: ${whole(facts.paris.lost)} lost.`, text: "Lyon reports on paper." },
    wave: { title: "The same reports. Every repair billed.", text: "Nobody hired, nobody retyping slips." },
    end: { title: "", text: "" },
  }[id];

  // The amount of the moment: the largest thing on screen.
  let amount: { value: string; label: string; tone: "lost" | "kept" } | null = null;
  if (id === "happened" && local >= TURNS_LOST) amount = { value: whole(between(0, focus.lost, (local - TURNS_LOST) / 0.8)), label: "never billed", tone: "lost" };
  if (id === "coldflow" && local >= PHONE + LINE_EVERY) {
    const share = (local - PHONE - LINE_EVERY) / (totalAt(day.lineCount) - PHONE - LINE_EVERY);
    amount = { value: share >= 1 ? euros(focus.engine) : whole(between(focus.invoiced, focus.engine, share)), label: "billed", tone: "kept" };
  }
  if (id === "day") amount = local < DAY_RUNS ? { value: whole(lyonLost), label: "never billed in Lyon", tone: "lost" } : { value: whole(facts.paris.lost), label: `lost in Paris, ${facts.paris.visits} visits`, tone: "kept" };
  if (id === "wave") amount = { value: whole(waveLeft), label: "never billed", tone: waveLeft > 0 ? "lost" : "kept" };

  const card = id === "happened" ? (local < SLIP ? "slip" : "sent") : id === "coldflow" ? (local < PHONE ? "phone" : "engine") : null;
  const shownLines = Math.min(Math.floor((local - PHONE) / LINE_EVERY) + 1, day.lineCount + 1);
  const cardNode = card === "slip" ? <Slip focus={focus} tilt={wide} /> : card === "sent" ? <SentInvoice focus={focus} tilt={wide} /> : card === "phone" ? <Phone focus={focus} share={local / PHONE} tilt={wide} /> : card === "engine" ? <EngineInvoice focus={focus} shown={shownLines} tilt={wide} /> : null;
  const lostHere = day.visits.filter((v) => v.branch === "Lyon" && v.lost > 0 && endOf(v) <= minute);
  const visit = visits.find((v) => v.id === picked) ?? null;
  const action = !started ? "Play" : playing ? "Pause" : second >= FILM_LENGTH ? "Play again" : "Play";

  return (
    <main className="relative isolate h-svh min-h-[40rem] overflow-hidden bg-surface">
      <h1 className="sr-only">A €{Math.floor(focus.lost)} compressor, an {euros(focus.invoiced)} invoice: Monday 27 July 2026 at Brévane, replayed</h1>

      <IsoScene
        className={`absolute inset-x-0 top-0 h-[60svh] transition-[filter,opacity] duration-1000 md:h-full ${ended ? "opacity-70 saturate-50" : ""}`}
        streets={day.streets}
        depots={day.depots}
        stops={stops}
        places={day.places[city]}
        view={view}
        frame={frame}
        onPick={opening ? undefined : (visitId) => { setPlaying(false); setPicked(visitId); }}
        onDrawn={onDrawn}
        onFail={() => setStill(true)}
      />

      {/* Cards stand on the building, joined to its roof by a thin stem. On a phone they become a sheet above the caption. */}
      {wide && cardNode && (
        <div aria-hidden={false} className="pointer-events-none absolute inset-0 z-10">
          <svg className="absolute inset-0 size-full overflow-visible" aria-hidden>
            <line ref={stem} stroke="var(--color-ink)" strokeOpacity={0.5} strokeWidth={1.5} />
          </svg>
          <div ref={pin} key={card} className="absolute top-0 left-0">{cardNode}</div>
        </div>
      )}
      {showAmounts && (
        <div aria-hidden className="pointer-events-none absolute inset-0 z-10">
          {lostHere.map((v) => (
            <span key={v.id} ref={(node) => { if (node) amounts.current.set(v.id, node); else amounts.current.delete(v.id); }} className="absolute top-0 left-0 rounded-full bg-page px-2.5 py-1 text-sm font-semibold text-lost tabular-nums shadow-card motion-safe:animate-pop">
              {whole(v.lost)}
            </span>
          ))}
        </div>
      )}

      <header className="absolute inset-x-0 top-0 z-20 flex min-h-16 items-center justify-between gap-3 px-4 sm:px-6">
        <Logo height={26} />
        <div className="flex items-center gap-2">
          <SoundToggle />
          <Link href="/app" className="press glass-thin inline-flex min-h-11 items-center gap-2 rounded-full px-4 font-medium whitespace-nowrap hover:bg-page sm:px-5">
            Open the app
            <Icon name="arrow" size={18} />
          </Link>
        </div>
      </header>

      {opening ? (
        <div className="absolute inset-0 z-20 grid place-items-center bg-[radial-gradient(closest-side,rgb(255_255_255/0.92)_40%,rgb(255_255_255/0.6)_70%,rgb(255_255_255/0)_100%)] px-5">
          <div className="stagger flex max-w-3xl flex-col items-center gap-5 text-center sm:gap-7">
            <p className="text-3xl font-medium tracking-tight text-balance sm:text-6xl">
              A {whole(Math.floor(focus.lost))} compressor. An {euros(focus.invoiced)} invoice.
            </p>
            <p className="max-w-xl text-lg text-pretty text-muted sm:text-xl">Monday 27 July 2026 at Brévane, replayed from its own data.</p>
            <button type="button" onClick={start} data-sound="whoosh" aria-label={`Play the film, ${FILM_LENGTH} seconds`} className="press group relative grid size-36 place-items-center rounded-full">
              <Light still className="inset-[-35%] motion-safe:animate-breathe" />
              <span aria-hidden className="absolute inset-0 rounded-full border border-ink/20 motion-safe:animate-ring" />
              <span className="relative grid size-30 place-items-center rounded-full bg-ink text-on-ink shadow-float transition-transform duration-300 group-hover:scale-105">
                <Icon name="play" size={48} className="translate-x-1 fill-current" />
              </span>
            </button>
            <p className="text-base text-muted">Play · {FILM_LENGTH} seconds</p>
          </div>
        </div>
      ) : ended ? (
        <End facts={facts} onReplay={start} />
      ) : (
        <section aria-label="The film" className="absolute inset-x-0 bottom-0 z-20 flex flex-col items-center gap-3 bg-gradient-to-t from-page via-page/90 to-transparent px-4 pt-16 pb-3 sm:gap-4 sm:px-8 md:pt-28">
          {!wide && cardNode && <div className="w-full max-w-md [&>div]:w-full">{cardNode}</div>}
          {id === "coldflow" && wide && <Tag tone="live" icon="phone">Same repair, with coldflow.ai</Tag>}
          {amount && (
            <p className="flex flex-col items-center text-center">
              <span className={`figure text-6xl sm:text-8xl ${amount.tone === "lost" ? "text-lost" : "text-kept"}`}>{amount.value}</span>
              <span className={`text-lg font-medium ${amount.tone === "lost" ? "text-lost" : "text-kept"}`}>{amount.label}</span>
            </p>
          )}
          <div aria-live="polite" key={`${id}${typeof words.title === "string" ? words.title.slice(0, 12) : ""}`} className="flex max-w-4xl flex-col items-center gap-1 text-center motion-safe:animate-caption">
            <p className="text-2xl font-medium tracking-tight text-balance sm:text-4xl lg:text-5xl">{words.title}</p>
            <p className="text-lg text-pretty text-muted sm:text-xl">{words.text}</p>
          </div>
          <Controls second={second} playing={playing} action={action} onToggle={toggle} onSeek={(s) => { setStarted(true); setPicked(null); seek(s); }} onChapter={goTo} clock={clockText(minute)} />
          <p className="max-w-4xl text-center text-sm text-muted">{HONESTY}</p>
        </section>
      )}

      {visit && <VisitSheet visit={visit} onClose={() => setPicked(null)} />}
    </main>
  );
}

function Controls({ second, playing, action, onToggle, onSeek, onChapter, clock }: { second: number; playing: boolean; action: string; onToggle: () => void; onSeek: (second: number) => void; onChapter: (index: number) => void; clock: string }) {
  return (
    <div className="flex w-full max-w-2xl items-center gap-3">
      <button type="button" onClick={onToggle} data-sound="press" aria-label={action} className="press grid size-11 shrink-0 place-items-center rounded-full bg-ink text-on-ink hover:bg-ink/88">
        <Icon name={playing ? "pause" : "play"} size={20} className={playing ? "" : "translate-x-px fill-current"} />
      </button>
      <span className="w-12 shrink-0 text-base font-medium tabular-nums">{clock}</span>
      <div className="relative flex min-h-11 flex-1 items-center">
        <input
          type="range" min={0} max={FILM_LENGTH} step={0.1} value={second} data-sound="none"
          aria-label="Film position" aria-valuetext={`${Math.round(second)} of ${FILM_LENGTH} seconds`}
          onChange={(event) => onSeek(Number(event.target.value))}
          className="clock-slider relative w-full"
          style={{ "--done": `${(second / FILM_LENGTH) * 100}%` } as CSSProperties}
        />
        {CHAPTERS.map((chapter, i) => (
          <button
            key={chapter.id} type="button" onClick={() => onChapter(i)} aria-label={`Chapter ${i + 1}: ${chapter.name}`}
            className="absolute top-1/2 z-10 grid size-6 -translate-x-1/2 -translate-y-1/2 place-items-center"
            style={{ left: `calc(11px + (100% - 22px) * ${STARTS[i]! / FILM_LENGTH})` }}
          >
            <span className={`size-2 rounded-full ${second >= STARTS[i]! ? "bg-ink" : "bg-muted/50"}`} />
          </button>
        ))}
      </div>
    </div>
  );
}
