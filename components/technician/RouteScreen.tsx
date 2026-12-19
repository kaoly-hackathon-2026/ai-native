"use client";

import { useEffect, useState } from "react";
import { PageHeader } from "@/components/ui/PageHeader";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { longDate, slotText } from "@/lib/format";
import { useLanguage } from "@/lib/use-language";
import { useLiveEvents } from "@/lib/use-live-events";
import { REPORT_ANCHOR, ReportFlow } from "./ReportFlow";
import { Scanner } from "./Scanner";
import { TECHNICIAN_KEY } from "./technician-key";
import type { PartPlace, StopView } from "./views";

function PartToBring({ part }: { part: PartPlace }) {
  const { language, t } = useLanguage();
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
    <div>
      <p className="text-base text-muted">{t("Bring", "À prendre")}</p>
      <p className="text-lg font-medium">{part.name[language]}</p>
      <p className={part.inVan > 0 || part.arrivedForThisJob ? "text-muted" : "text-alert"}>{where}</p>
    </div>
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
      <p className="flex flex-wrap items-center gap-x-3 text-lg text-muted">
        <span>{slotText(stop.slot, language)}</span>
        <span>·</span>
        <span>{stop.reason[language]}</span>
        {stop.urgent && <span className="font-medium text-alert">{t("Urgent", "Urgent")}</span>}
      </p>
      <div>
        <h1 className="text-4xl font-medium tracking-tight text-balance">{stop.customer}</h1>
        <a href={stop.directionsUrl} target="_blank" rel="noreferrer" className="mt-2 inline-flex min-h-11 items-center text-lg text-accent underline-offset-4 hover:underline">
          {stop.address}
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
        <figure>
          <figcaption className="text-base text-muted">{t("The customer said", "Le client a dit")}</figcaption>
          {language === "en" && stop.customerWordsInEnglish ? (
            <>
              <blockquote className="text-xl">“{stop.customerWordsInEnglish}”</blockquote>
              <p className="mt-1 text-base text-muted">
                In French: <span lang="fr">“{stop.customerWords}”</span>
              </p>
            </>
          ) : (
            <>
              <blockquote lang="fr" className="text-xl">
                “{stop.customerWords}”
              </blockquote>
              {language === "en" && <p className="mt-1 text-base text-muted">In French: the translation is not available right now.</p>}
            </>
          )}
        </figure>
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

  useEffect(() => localStorage.setItem(TECHNICIAN_KEY, technicianId), [technicianId]);

  const reported = new Set(events.flatMap((event) => (event.kind === "reported" ? [event.stopId] : [])));
  const officeAnswer = new Map(events.flatMap((event) => (event.kind === "trip_checked" ? [[event.stopId, event.answer] as const] : [])));
  const left = stops.filter((stop) => !reported.has(stop.id));
  const [current, ...later] = left;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <PageHeader>
        <LanguageChoice />
      </PageHeader>
      <main className="flex flex-1 flex-col gap-8 px-5 pb-10">
        <p className="text-lg text-muted">
          {firstName} · {longDate(date, language)}
        </p>
        {error && <Notice>{t("Connection lost. Your report is kept on this phone.", "Connexion perdue. Votre rapport reste sur ce téléphone.")}</Notice>}
        {current ? (
          <>
            <CurrentStop stop={current} answer={officeAnswer.get(current.id) ?? null} />
            <div id={REPORT_ANCHOR} className="scroll-mt-4">
              <ReportFlow
                key={`${current.id}-${round}`}
                stopId={current.id}
                technicianId={technicianId}
                author={firstName}
                suggestion={current.suggestion}
                send={send}
                onDone={() => {
                  setRound((n) => n + 1);
                  void refresh();
                  window.scrollTo({ top: 0 });
                }}
              />
            </div>
          </>
        ) : (
          <p className="text-4xl font-medium tracking-tight">{t("No stop left today.", "Plus d'arrêt aujourd'hui.")}</p>
        )}
        <Button look="secondary" onClick={() => setScanning(true)} className="w-full">
          {t("Scan a machine", "Scanner une machine")}
        </Button>
        {later.length > 0 && (
          <section className="flex flex-col">
            <h2 className="text-base text-muted">{later.length === 1 ? t("Then", "Ensuite") : t(`Then, ${later.length} stops`, `Ensuite, ${later.length} arrêts`)}</h2>
            <ul>
              {later.map((stop) => (
                <li key={stop.id} className="flex items-baseline gap-4 border-b border-line py-4 last:border-b-0">
                  <span className="w-14 shrink-0 tabular-nums text-muted">{stop.slot.slice(0, 5)}</span>
                  <span className="flex-1">
                    {stop.customer}
                    <span className="block text-base text-muted">
                      {stop.reason[language]}
                      {stop.urgent && <span className="text-alert"> · {t("Urgent", "Urgent")}</span>}
                    </span>
                  </span>
                </li>
              ))}
            </ul>
          </section>
        )}
      </main>
      {scanning && <Scanner onClose={() => setScanning(false)} />}
    </div>
  );
}
