"use client";

import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Light } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Snowflake } from "@/components/ui/Snowflake";
import { Tag } from "@/components/ui/Tag";
import { longDate } from "@/lib/format";
import { bringIntoView } from "@/lib/scroll";
import { remember } from "@/lib/storage";
import { useLanguage } from "@/lib/use-language";
import { useLiveEvents } from "@/lib/use-live-events";
import { ROW_GAP, Rail, type NodeKind, type Stretch } from "./DayLine";
import { DayStrip } from "./DayStrip";
import { FocusStop } from "./FocusStop";
import { REPORT_ANCHOR, ReportFlow } from "./ReportFlow";
import { Scanner } from "./Scanner";
import { TECHNICIAN_KEY } from "./technician-key";
import { stopsLeft, type StopView } from "./views";

/** Starts the day over: takes back this technician's reports for today, after a second tap. */
function StartOver({ technicianId, onDone }: { technicianId: string; onDone: () => Promise<void> }) {
  const { t } = useLanguage();
  const [asking, setAsking] = useState(false);
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);

  const startOver = async () => {
    setBusy(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/state?technician=${encodeURIComponent(technicianId)}`, { method: "DELETE" });
      if (!response.ok) throw new Error();
      await onDone();
      setAsking(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  if (!asking)
    return (
      <Button look="quiet" className="self-center" onClick={() => setAsking(true)}>
        <Icon name="rotate" size={20} />
        {t("Start the day over", "Recommencer la journée")}
      </Button>
    );
  return (
    <div className="card flex flex-col items-center gap-4 px-5 py-5 text-center">
      <p className="text-lg text-pretty">{t("Erase today's reports and start from the first stop?", "Effacer les rapports du jour et repartir du premier arrêt ?")}</p>
      {failed && <Notice>{t("That did not work. Try again.", "Cela n'a pas marché. Réessayez.")}</Notice>}
      <div className="flex flex-wrap justify-center gap-3">
        <Button look="secondary" onClick={() => setAsking(false)} disabled={busy}>
          {t("Cancel", "Annuler")}
        </Button>
        <Button onClick={startOver} disabled={busy}>
          <Icon name="rotate" size={22} />
          {t("Start over", "Recommencer")}
        </Button>
      </div>
    </div>
  );
}

/** How far the stop after the one in focus tucks under it, like the next card of a pile. */
const TUCK = "2.5rem";

/** A stop already reported: folded to one line on the route. */
function DoneRow({ stop }: { stop: StopView }) {
  const { t } = useLanguage();
  return (
    <div className="flex min-h-14 items-start gap-x-3 py-3.5 text-lg leading-snug">
      <span className="tabular-nums text-muted">{stop.slot.slice(0, 5)}</span>
      <span className="min-w-0 flex-1 text-pretty">{stop.customer}</span>
      <Tag tone="kept" icon="check" className="-my-1 shrink-0">
        {t("Reported", "Envoyé")}
      </Tag>
    </div>
  );
}

/** A stop still to come: time, customer, one tag. Pressing it brings it into focus. */
function LaterCard({ stop, tucked, onChoose }: { stop: StopView; tucked: boolean; onChoose: () => void }) {
  const { language, t } = useLanguage();
  return (
    <button
      type="button"
      onClick={onChoose}
      className={`press card flex w-full flex-col items-start gap-1 px-5 pb-4 text-left hover:border-live/40 ${tucked ? "" : "pt-4"}`}
      style={tucked ? { paddingTop: `calc(${TUCK} + 1rem)` } : undefined}
    >
      <span className="sr-only">{t("Show this stop:", "Voir cet arrêt :")} </span>
      <span className="flex w-full flex-wrap items-center gap-x-3 gap-y-2">
        <span className="text-lg tabular-nums">{stop.slot.slice(0, 5)}</span>
        {stop.urgent ? (
          <Tag tone="lost" icon="alert">
            {t("Urgent", "Urgent")}
          </Tag>
        ) : (
          <Tag>{stop.reason[language]}</Tag>
        )}
      </span>
      <span className="text-lg font-medium text-pretty">{stop.customer}</span>
    </button>
  );
}

/** "My next stop": the day as a route, the stop in focus hanging from it, one button to report. */
export function RouteScreen({ technicianId, firstName, date, stops }: { technicianId: string; firstName: string; date: string; stops: StopView[] }) {
  const { language, t } = useLanguage();
  const { events, error, send, refresh } = useLiveEvents(firstName);
  const [scanning, setScanning] = useState(false);
  /** The stop whose report was started: kept mounted while the technician looks back at the stop, so nothing said is lost. */
  const [opened, setOpened] = useState<string | null>(null);
  const [showReport, setShowReport] = useState(false);
  /** The stop the technician picked from the route; by default, the first one not reported. */
  const [chosen, setChosen] = useState<string | null>(null);
  /** Changes on "Next stop", so that the report form starts afresh. */
  const [round, setRound] = useState(0);
  /** The stop whose report is confirmed, kept on screen until the technician moves on: the suggestion is still to make. */
  const [held, setHeld] = useState<string | null>(null);
  const focusCard = useRef<HTMLDivElement>(null);

  useEffect(() => remember(TECHNICIAN_KEY, technicianId), [technicianId]);

  const reported = new Set(events.flatMap((event) => (event.kind === "reported" ? [event.stopId] : [])));
  const officeAnswer = new Map(events.flatMap((event) => (event.kind === "trip_checked" ? [[event.stopId, event.answer] as const] : [])));
  const left = stopsLeft(stops, reported, held);
  const current = (held ? left[0] : left.find((stop) => stop.id === chosen) ?? left[0]) ?? null;
  const finished = !current;
  const reporting = showReport && opened !== null && opened === current?.id;
  const nowIndex = current ? stops.indexOf(current) : stops.length;
  /** The route is solid as far as the first stop not reported: what is behind the van. */
  const firstLeft = stops.findIndex((stop) => left.includes(stop));
  const reach = firstLeft === -1 ? stops.length : firstLeft;
  const kindOf = (i: number): NodeKind => (i === nowIndex ? (reported.has(stops[i]!.id) ? "sent" : "now") : reported.has(stops[i]!.id) ? "done" : "later");
  const stretch = (to: number): Stretch => (finished ? "finished" : to <= reach ? "done" : "ahead");

  const choose = (id: string) => {
    setChosen(id);
    setShowReport(false);
    requestAnimationFrame(() => bringIntoView(focusCard.current, "start"));
  };

  const openReport = () => {
    if (current && opened !== current.id) setOpened(current.id);
    setShowReport(true);
    requestAnimationFrame(() => bringIntoView(document.getElementById(REPORT_ANCHOR), "start"));
  };

  /** The stop the technician goes to once this one is reported. */
  const nextAfter = (stop: StopView) => left.find((other) => other.id !== stop.id && other.id !== held) ?? null;

  const rows = stops.length + (finished ? 1 : 0);

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-linear-to-b from-surface to-line">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-[30rem] flex-col">
        <PageHeader>
          <LanguageChoice />
        </PageHeader>
        <main className={`flex flex-1 flex-col gap-5 px-3 sm:px-4 ${reporting ? "pb-10" : "pb-40"}`}>
          <p className="px-2 text-lg">
            <span className="font-medium">{firstName}</span> · {longDate(date, language)}
          </p>
          {!reporting && <DayStrip stops={stops} reported={reported} current={current} onChoose={choose} />}
          {error && <Notice>{t("Connection lost. Your report is kept on this phone.", "Connexion perdue. Votre rapport reste sur ce téléphone.")}</Notice>}

          <ol aria-label={t("Today's route", "La tournée du jour")} className="flex flex-col" style={{ gap: ROW_GAP }}>
            {stops.map((stop, i) => {
              const kind = kindOf(i);
              const tucked = kind === "later" && i > 0 && (kindOf(i - 1) === "now" || kindOf(i - 1) === "sent") && !reporting;
              return (
                <li
                  key={stop.id}
                  className={`relative grid grid-cols-[2.75rem_1fr] gap-x-2 ${kind === "now" || kind === "sent" ? "z-10" : ""}`}
                  style={tucked ? { marginTop: `calc(-1 * (${TUCK} + ${ROW_GAP}))` } : undefined}
                  aria-current={kind === "now" || kind === "sent" ? "step" : undefined}
                >
                  <Rail kind={kind} above={i > 0 ? stretch(i) : null} below={i < rows - 1 ? stretch(i + 1) : null} shift={tucked ? TUCK : "0rem"} />
                  <div className="min-w-0">
                    {kind === "done" && <DoneRow stop={stop} />}
                    {kind === "later" && <LaterCard stop={stop} tucked={tucked} onChoose={() => choose(stop.id)} />}
                    {(kind === "now" || kind === "sent") && (
                      <div ref={focusCard} className="relative scroll-mt-4">
                        {/* The one lit area of the screen, behind the top of the stop in focus. */}
                        <Light level={0.35} className="-inset-x-10 -top-14 h-72 opacity-60" />
                        <article key={stop.id} className="card relative animate-rise p-5 shadow-float sm:p-6">
                          <FocusStop stop={stop} answer={officeAnswer.get(stop.id) ?? null} compact={reporting} />
                          {opened === stop.id && (
                            <div id={REPORT_ANCHOR} hidden={!reporting} className="mt-6 scroll-mt-4 border-t border-line pt-6">
                              {held !== stop.id && (
                                <Button look="quiet" className="-mt-2 mb-3 -ml-3" onClick={() => setShowReport(false)}>
                                  <Icon name="back" size={20} />
                                  {t("Back to the stop", "Retour à l'arrêt")}
                                </Button>
                              )}
                              <ReportFlow
                                key={`${stop.id}-${round}`}
                                stopId={stop.id}
                                technicianId={technicianId}
                                author={firstName}
                                machine={stop.machine && stop.machineId ? { id: stop.machineId, name: `${stop.machine.name[language]} ${stop.machine.brand}` } : null}
                                suggestion={stop.suggestion}
                                next={nextAfter(stop) && { time: nextAfter(stop)!.slot.slice(0, 5), customer: nextAfter(stop)!.customer }}
                                send={send}
                                shown={reporting}
                                onConfirm={() => setHeld(stop.id)}
                                onDone={async () => {
                                  await refresh();
                                  setHeld(null);
                                  setOpened(null);
                                  setShowReport(false);
                                  setChosen(null);
                                  setRound((n) => n + 1);
                                  window.scrollTo({ top: 0 });
                                }}
                              />
                            </div>
                          )}
                        </article>
                      </div>
                    )}
                  </div>
                </li>
              );
            })}
            {finished && (
              <li className="relative grid grid-cols-[2.75rem_1fr] gap-x-2">
                <Rail kind="finished" above={stops.length > 0 ? "finished" : null} below={null} />
                <section className="card flex animate-rise flex-col items-center gap-6 px-6 py-10 text-center">
                  <Snowflake size={88} lit />
                  <p className="text-3xl font-medium tracking-tight text-balance">{t("No stop left today.", "Plus d'arrêt aujourd'hui.")}</p>
                  <Tag tone="kept" icon="check">
                    {t("Day finished", "Journée terminée")}
                  </Tag>
                </section>
              </li>
            )}
          </ol>
          {stops.some((stop) => reported.has(stop.id)) && !reporting && (
            <StartOver
              technicianId={technicianId}
              onDone={async () => {
                await refresh();
                setHeld(null);
                setOpened(null);
                setShowReport(false);
                setChosen(null);
                setRound((n) => n + 1);
                window.scrollTo({ top: 0 });
              }}
            />
          )}
        </main>
      </div>

      {/* The action, always within reach of a thumb. Hidden while the report has its own buttons. */}
      {!reporting && (
        <div className="glass-thin fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div data-tour="route-report" className="mx-auto flex w-full max-w-[30rem] items-start gap-3 px-4 pt-3">
            {current ? (
              <Button onClick={openReport} className="min-h-16 flex-1 text-xl">
                <Icon name="mic" size={26} />
                {t("Report this visit", "Raconter la visite")}
              </Button>
            ) : (
              <Button look="secondary" onClick={() => setScanning(true)} className="min-h-16 flex-1 text-xl">
                <Icon name="scan" size={26} />
                {t("Scan a machine", "Scanner une machine")}
              </Button>
            )}
            {current && (
              <button
                type="button"
                onClick={() => setScanning(true)}
                className="press group flex shrink-0 flex-col items-center gap-1 rounded-block"
                aria-label={t("Scan the machine", "Scanner la machine")}
              >
                <span className="glass grid size-16 place-items-center rounded-full group-hover:bg-page">
                  <Icon name="scan" size={28} />
                </span>
                <span aria-hidden className="text-sm font-medium">
                  {t("Scan", "Scanner")}
                </span>
              </button>
            )}
          </div>
        </div>
      )}
      {scanning && <Scanner onClose={() => setScanning(false)} />}
    </div>
  );
}
