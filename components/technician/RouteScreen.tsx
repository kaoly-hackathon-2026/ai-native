"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Button } from "@/components/ui/Button";
import { Block } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Light } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { Snowflake } from "@/components/ui/Snowflake";
import { longDate, slotText } from "@/lib/format";
import { useLanguage } from "@/lib/use-language";
import { useLiveEvents } from "@/lib/use-live-events";
import { REPORT_ANCHOR, ReportFlow } from "./ReportFlow";
import { Scanner } from "./Scanner";
import { TECHNICIAN_KEY } from "./technician-key";
import { stopsLeft, type PartPlace, type StopView } from "./views";

function PartToBring({ part }: { part: PartPlace }) {
  const { language, t } = useLanguage();
  const ready = part.inVan > 0 || part.arrivedForThisJob;
  const where =
    part.inVan > 0
      ? t("In your van", "Dans votre camion")
      : part.arrivedForThisJob
        ? t("Arrived for this job: pick it up at the warehouse", "Arrivée pour ce dépannage : à prendre au dépôt")
        : part.warehouse > 0
        ? t(`Not in your van. ${part.warehouse} at the warehouse`, `Pas dans votre camion. ${part.warehouse} au dépôt`)
        : part.otherBranch > 0
          ? t(`Not in your van or the warehouse. ${part.otherBranch} in ${part.otherBranchName}`, `Ni dans le camion ni au dépôt. ${part.otherBranch} à ${part.otherBranchName}`)
          : t("Out of stock everywhere", "En rupture partout");
  return (
    <Block className="flex items-start gap-4">
      <span className={`grid size-11 shrink-0 place-items-center rounded-full bg-page ${ready ? "text-ink" : "text-alert"}`}>
        <Icon name="box" />
      </span>
      <div className="min-w-0">
        <p className="text-base text-muted">{t("Bring", "À prendre")}</p>
        <p className="text-lg font-medium text-pretty">{part.name[language]}</p>
        <p className={ready ? "text-muted" : "text-alert"}>{where}</p>
      </div>
    </Block>
  );
}

/** "the 11th" → "dans le 11e", a town → "à Colombes". */
const frenchArea = (area: string) => {
  const district = /^the (\d+)/.exec(area);
  return district ? `dans le ${district[1]}${district[1] === "1" ? "er" : "e"}` : `à ${area}`;
};

const dayMonth = (date: string, language: "en" | "fr") =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date));

/** A notice, never a cancellation: the stop stays on the route and the office decides. */
function MayBeDone({ stop, answer }: { stop: StopView; answer: "keep" | "already_done" | null }) {
  const { language, t } = useLanguage();
  const done = stop.mayBeDone!;
  const day = dayMonth(done.date, language);
  if (answer === "keep") return <p className="text-lg text-muted">{t("The office checked: the trip is needed.", "Le bureau a vérifié : le passage est nécessaire.")}</p>;
  if (answer === "already_done")
    return <Notice>{t("The office confirmed this repair is already done. Call them before you go.", "Le bureau confirme que la réparation est déjà faite. Appelez-le avant de partir.")}</Notice>;
  return (
    <Notice>
      {done.invoiced
        ? t(`This repair may already be done: return visit on ${day}, invoiced.`, `Cette réparation est peut-être déjà faite : retour le ${day}, facturé.`)
        : t(`This repair may already be done: return visit on ${day}.`, `Cette réparation est peut-être déjà faite : retour le ${day}.`)}{" "}
      {t("Check with the office before you go.", "Vérifiez avec le bureau avant de partir.")}
      {stop.suggestion?.kind === "leak_check" && stop.machine && (
        <span className="mt-2 block">
          {t(
            `If the office confirms, use this slot for the leak check on the ${stop.machine.name.en.toLowerCase()}.`,
            `Si le bureau confirme, gardez ce créneau pour le contrôle d'étanchéité : ${stop.machine.name.fr.toLowerCase()}.`,
          )}
        </span>
      )}
    </Notice>
  );
}

function CurrentStop({ stop, answer }: { stop: StopView; answer: "keep" | "already_done" | null }) {
  const { language, t } = useLanguage();
  return (
    <section className="flex flex-col gap-5">
      {stop.mayBeDone && <MayBeDone stop={stop} answer={answer} />}
      <p className="flex flex-wrap items-center gap-2 text-base">
        <span className="inline-flex min-h-9 items-center gap-2 rounded-full bg-surface px-3.5 tabular-nums">
          <Icon name="clock" size={18} className="text-muted" />
          {slotText(stop.slot, language)}
        </span>
        <span className="inline-flex min-h-9 items-center rounded-full bg-surface px-3.5">{stop.reason[language]}</span>
        {stop.urgent && <span className="inline-flex min-h-9 items-center rounded-full border border-alert/30 px-3.5 font-medium text-alert">{t("Urgent", "Urgent")}</span>}
      </p>
      <div>
        <h1 className="text-4xl leading-[1.05] font-medium tracking-tight text-balance">{stop.customer}</h1>
        <a
          href={stop.directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="press mt-3 -ml-2 flex min-h-14 items-center gap-3 rounded-block px-2 text-lg text-accent underline-offset-4 hover:bg-surface hover:underline"
        >
          <Icon name="pin" />
          <span className="min-w-0 text-pretty">{stop.address}</span>
        </a>
      </div>
      {stop.machine && (
        <p className="text-lg">
          {stop.machine.name[language]} {stop.machine.brand}
          <span className="text-muted">
            {" "}
            · {stop.machine.place[language]}
            {stop.machine.installedYear && ` · ${stop.machine.installedYear}`}
          </span>
        </p>
      )}
      {stop.customerWords && (
        <Block>
          <figure>
            <figcaption className="text-base text-muted">{t("The customer said", "Le client a dit")}</figcaption>
            {language === "en" && stop.customerWordsInEnglish ? (
              <>
                <blockquote className="mt-1 text-xl text-pretty">“{stop.customerWordsInEnglish}”</blockquote>
                <p className="mt-2 text-base text-muted">
                  In French: <span lang="fr">“{stop.customerWords}”</span>
                </p>
              </>
            ) : (
              <>
                <blockquote lang="fr" className="mt-1 text-xl text-pretty">
                  “{stop.customerWords}”
                </blockquote>
                {language === "en" && <p className="mt-2 text-base text-muted">In French: the translation is not available right now.</p>}
              </>
            )}
          </figure>
        </Block>
      )}
      {stop.partToBring && <PartToBring part={stop.partToBring} />}
      {stop.colleagueWithPart && (
        <p className="-mt-3 text-lg">
          {t(
            `${stop.colleagueWithPart.firstName} (${stop.colleagueWithPart.technicianId}) has it in their van and works in ${stop.colleagueWithPart.area} today.`,
            `${stop.colleagueWithPart.firstName} (${stop.colleagueWithPart.technicianId}) l'a dans son camion et travaille ${frenchArea(stop.colleagueWithPart.area)} aujourd'hui.`,
          )}
        </p>
      )}
    </section>
  );
}

/** "My next stop": the stop, one big button to report, the scan, and what is left today. Nothing else. */
export function RouteScreen({ technicianId, firstName, date, stops }: { technicianId: string; firstName: string; date: string; stops: StopView[] }) {
  const { language, t } = useLanguage();
  const { events, error, send, refresh } = useLiveEvents(firstName);
  const [scanning, setScanning] = useState(false);
  /** Changes on "Next stop", so that the report form starts afresh. */
  const [round, setRound] = useState(0);
  /** The stop whose report is confirmed, kept on screen until the technician moves on. */
  const [reporting, setReporting] = useState<string | null>(null);

  useEffect(() => localStorage.setItem(TECHNICIAN_KEY, technicianId), [technicianId]);

  const reported = new Set(events.flatMap((event) => (event.kind === "reported" ? [event.stopId] : [])));
  const officeAnswer = new Map(events.flatMap((event) => (event.kind === "trip_checked" ? [[event.stopId, event.answer] as const] : [])));
  const [current, ...later] = stopsLeft(stops, reported, reporting);
  const [next, ...rest] = later;

  return (
    <div className="relative min-h-dvh overflow-x-clip">
      {/* The one lit area of the screen: the light the current stop rests on. */}
      {current && (
        <div aria-hidden className="pointer-events-none absolute inset-0 sm:opacity-70">
          <Light level={0.35} className="top-0 left-1/2 h-[34rem] w-[min(150vw,68rem)] -translate-x-1/2" />
        </div>
      )}
      <div className="relative mx-auto flex min-h-dvh max-w-xl flex-col">
      <PageHeader>
        <LanguageChoice />
      </PageHeader>
      <main className="relative flex flex-1 flex-col gap-6 px-4 pb-10 sm:px-5">
        <p className="relative px-2 text-lg">
          <span className="font-medium">{firstName}</span> · {longDate(date, language)}
        </p>
        {error && <Notice>{t("Connection lost. Your report is kept on this phone.", "Connexion perdue. Votre rapport reste sur ce téléphone.")}</Notice>}
        {current ? (
          <div className="relative">
            <div key={current.id} className="card relative z-10 flex animate-rise flex-col gap-7 p-5 shadow-float sm:p-7">
              <CurrentStop stop={current} answer={officeAnswer.get(current.id) ?? null} />
              <div id={REPORT_ANCHOR} className="scroll-mt-4 border-t border-line pt-6">
                <ReportFlow
                  key={`${current.id}-${round}`}
                  stopId={current.id}
                  technicianId={technicianId}
                  author={firstName}
                  suggestion={current.suggestion}
                  send={send}
                  onConfirm={() => setReporting(current.id)}
                  onDone={async () => {
                    await refresh();
                    setReporting(null);
                    setRound((n) => n + 1);
                    window.scrollTo({ top: 0 });
                  }}
                />
              </div>
            </div>
            {/* The next stop, peeking out from under the current one. */}
            {next && (
              <div className="glass-thin relative mx-4 -mt-7 flex items-baseline gap-3 rounded-b-card px-5 pt-11 pb-4">
                <span className="shrink-0 text-base text-muted">{t("Next", "Suivant")}</span>
                <span className="shrink-0 tabular-nums">{next.slot.slice(0, 5)}</span>
                <span className="min-w-0 truncate font-medium">{next.customer}</span>
              </div>
            )}
          </div>
        ) : (
          <div className="relative flex flex-col items-center gap-8 py-14 text-center">
            <Snowflake size={112} lit />
            <p className="relative text-4xl font-medium tracking-tight text-balance">{t("No stop left today.", "Plus d'arrêt aujourd'hui.")}</p>
          </div>
        )}
        <Button look="secondary" onClick={() => setScanning(true)} className="relative w-full">
          <Icon name="scan" />
          {t("Scan a machine", "Scanner une machine")}
        </Button>
        {rest.length > 0 && (
          <section className="relative flex flex-col px-2 pt-2">
            <h2 className="text-base text-muted">{rest.length === 1 ? t("Then", "Ensuite") : t(`Then, ${rest.length} stops`, `Ensuite, ${rest.length} arrêts`)}</h2>
            <ol className="mt-2">
              {rest.map((stop, i) => (
                <li key={stop.id} className="relative flex items-baseline gap-4 py-3.5 pl-7">
                  {/* The line of the day, with one mark per stop. */}
                  {i < rest.length - 1 && <span aria-hidden className="absolute top-7 bottom-[-0.75rem] left-[5px] w-px bg-line" />}
                  <span aria-hidden className="absolute top-[1.35rem] left-0 size-[11px] rounded-full border-2 border-muted/60 bg-page" />
                  <span className="w-14 shrink-0 tabular-nums text-muted">{stop.slot.slice(0, 5)}</span>
                  <span className="min-w-0 flex-1">
                    {stop.customer}
                    <span className="block text-base text-muted">
                      {stop.reason[language]}
                      {stop.urgent && <span className="text-alert"> · {t("Urgent", "Urgent")}</span>}
                    </span>
                  </span>
                </li>
              ))}
            </ol>
          </section>
        )}
      </main>
      </div>
      {scanning && <Scanner onClose={() => setScanning(false)} />}
    </div>
  );
}
