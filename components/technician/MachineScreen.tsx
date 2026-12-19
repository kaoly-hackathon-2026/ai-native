"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { MachineViewer, type MachineFact } from "@/components/machine/MachineViewer";
import { ButtonLink } from "@/components/ui/Button";
import { Block, Card } from "@/components/ui/Card";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Light } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Snowflake } from "@/components/ui/Snowflake";
import { longDate, slotText } from "@/lib/format";
import { play } from "@/lib/sound";
import { useLanguage, type Language } from "@/lib/use-language";
import { dateWithYear } from "./dates";
import { TECHNICIAN_KEY } from "./technician-key";
import type { CustomerMachineView, PartPlace, TechnicianMachineView } from "./views";

type Viewer = "customer" | "technician";
type T = (english: string, french: string) => string;

const noSubscription = () => () => {};

/** "12 Nov 2026": short enough for a label pinned to the machine. */
const shortDate = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date));

/** "Tue 1 Dec": the day of a visit that is coming. */
const comingDay = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));

function partWhere(part: PartPlace, t: T) {
  if (part.inVan > 0) return t(`${part.inVan} in your van`, `${part.inVan} dans votre camion`);
  if (part.warehouse > 0) return t(`${part.warehouse} at the warehouse`, `${part.warehouse} au dépôt`);
  if (part.otherBranch > 0) return t(`${part.otherBranch} in ${part.otherBranchName}`, `${part.otherBranch} à ${part.otherBranchName}`);
  return t("Out of stock", "En rupture");
}

/** The technician's view is only asked for once it is chosen. A failure is said, and can be tried again. */
function useTechnicianDetails(token: string, technicianId: string | null, wanted: boolean) {
  const [details, setDetails] = useState<TechnicianMachineView | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    if (!wanted || details) return;
    const query = technicianId ? `?technician=${encodeURIComponent(technicianId)}` : "";
    const stop = new AbortController();
    fetch(`/m/${encodeURIComponent(token)}/technician${query}`, { signal: stop.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((body: TechnicianMachineView) => setDetails(body))
      .catch(() => !stop.signal.aborted && setFailed(true));
    return () => stop.abort();
  }, [token, technicianId, wanted, details, attempt]);

  return {
    details,
    failed,
    retry: () => {
      setFailed(false);
      setAttempt((n) => n + 1);
    },
  };
}

function TechnicianDetails({ details, language, t }: { details: TechnicianMachineView; language: Language; t: T }) {
  return (
    <div className="stagger flex flex-col gap-4">
      <Card className="flex items-start gap-4">
        <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface">
          <Icon name="shield" />
        </span>
        <div>
          <p className="text-xl font-medium tracking-tight">{details.contract[language]}</p>
          {details.warranty && (
            <p className="mt-1 text-muted">
              {details.warranty.running
                ? t(
                    `${details.warranty.manufacturer} warranty on parts until ${dateWithYear(details.warranty.endsOn, language)}`,
                    `Garantie ${details.warranty.manufacturer} sur les pièces jusqu'au ${dateWithYear(details.warranty.endsOn, language)}`,
                  )
                : t(
                    `${details.warranty.manufacturer} warranty ended on ${dateWithYear(details.warranty.endsOn, language)}`,
                    `Garantie ${details.warranty.manufacturer} terminée le ${dateWithYear(details.warranty.endsOn, language)}`,
                  )}
            </p>
          )}
        </div>
      </Card>
      {details.usualParts.length > 0 && (
        <Card>
          <h2 className="flex items-center gap-3 text-base text-muted">
            <Icon name="box" size={20} />
            {t("Parts already fitted on it", "Pièces déjà posées dessus")}
          </h2>
          <ul className="mt-3 flex flex-col gap-2">
            {details.usualParts.map((part) => (
              <li key={part.name.en}>
                <Block className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 py-3.5">
                  <span className="font-medium">{part.name[language]}</span>
                  <span className={part.inVan > 0 ? "text-ink" : "text-muted"}>{partWhere(part, t)}</span>
                </Block>
              </li>
            ))}
          </ul>
        </Card>
      )}
      <Card>
        <h2 className="flex items-center gap-3 text-base text-muted">
          <Icon name="wrench" size={20} />
          {t("Last visits", "Dernières visites")}
        </h2>
        {details.history.length === 0 ? (
          <p className="py-3">{t("No visit recorded on this machine.", "Aucune visite enregistrée sur cette machine.")}</p>
        ) : (
          <ol className="mt-4 flex flex-col">
            {details.history.map((visit, i) => (
              <li key={i} className="relative flex flex-col gap-1 border-l border-line pb-6 pl-6 last:border-transparent last:pb-0">
                <span aria-hidden className={`absolute top-1.5 -left-[5px] size-[9px] rounded-full ${i === 0 ? "bg-ink ring-4 ring-surface" : "bg-line"}`} />
                <p className="flex flex-wrap gap-x-2">
                  <span className="font-medium">{visit.date ? dateWithYear(visit.date, language) : t("Date unknown", "Date inconnue")}</span>
                  <span className="text-muted">
                    · {visit.reason[language]} · {visit.outcome[language]}
                  </span>
                </p>
                {visit.frenchReport && (
                  <p lang="fr" className="text-muted">
                    “{visit.frenchReport}”
                  </p>
                )}
                {visit.parts.length > 0 && <p>{visit.parts.map((part) => part[language]).join(", ")}</p>}
              </li>
            ))}
          </ol>
        )}
      </Card>
    </div>
  );
}

/** The page behind a machine's label: the machine itself, turning, with what the customer needs or what a technician must know before opening it. */
export function MachineScreen({ view }: { view: CustomerMachineView }) {
  const { language, t } = useLanguage();
  const technicianId = useSyncExternalStore(noSubscription, () => localStorage.getItem(TECHNICIAN_KEY), () => null);
  const [chosen, setChosen] = useState<Viewer | null>(null);
  const viewer: Viewer = chosen ?? (technicianId ? "technician" : "customer");
  const { machine, nextVisit, lastVisit } = view;
  const { details, failed, retry } = useTechnicianDetails(machine.token, technicianId, viewer === "technician");

  // A label was read: say so. Silent when the browser has not been touched yet.
  useEffect(() => play("scan"), []);

  const lastText = lastVisit ? `${shortDate(lastVisit.date, language)} · ${lastVisit.outcome[language]}` : t("None on record", "Aucune enregistrée");
  const customerFacts: MachineFact[] = [
    { anchor: "tech", label: t("Last visit", "Dernière visite"), value: lastText },
    machine.installedYear
      ? { anchor: "plate", label: t("In service since", "En service depuis"), value: String(machine.installedYear) }
      : { anchor: "plate", label: t("Model", "Modèle"), value: machine.model },
    { anchor: "base", label: t("Where", "Emplacement"), value: machine.place[language] },
    {
      anchor: "front",
      label: t("Next visit", "Prochaine visite"),
      value: nextVisit ? `${comingDay(nextVisit.date, language)}, ${slotText(nextVisit.slot, language)}` : t("None planned", "Aucune prévue"),
    },
  ];
  const latest = details?.history[0];
  const part = details?.usualParts[0];
  const technicianFacts: MachineFact[] | null = details && [
    {
      anchor: "tech",
      label: t("Last repair", "Dernière réparation"),
      value: latest ? `${latest.date ? shortDate(latest.date, language) : t("Date unknown", "Date inconnue")} · ${latest.outcome[language]}` : t("None on record", "Aucune enregistrée"),
    },
    { anchor: "plate", label: t("Contract", "Contrat"), value: details.contract[language] },
    part ? { anchor: "base", label: t("Part fitted before", "Pièce déjà posée"), value: `${part.name[language]} · ${partWhere(part, t)}` } : customerFacts[2]!,
    details.warranty
      ? {
          anchor: "front",
          label: t("Parts warranty", "Garantie pièces"),
          value: details.warranty.running ? t(`Until ${shortDate(details.warranty.endsOn, language)}`, `Jusqu'au ${shortDate(details.warranty.endsOn, language)}`) : t(`Ended ${shortDate(details.warranty.endsOn, language)}`, `Terminée le ${shortDate(details.warranty.endsOn, language)}`),
        }
      : customerFacts[1]!.anchor === "plate" && machine.installedYear
        ? { anchor: "front", label: t("In service since", "En service depuis"), value: String(machine.installedYear) }
        : customerFacts[3]!,
  ];
  const facts = viewer === "technician" && technicianFacts ? technicianFacts : customerFacts;

  // The light leans green when the last visit fixed the machine, coral when something is still open.
  const level = !lastVisit ? 0.5 : lastVisit.outcome.en === "Fixed" ? 0.9 : 0.15;
  const reportHref = `/call?machine=${encodeURIComponent(machine.token)}`;
  const reportText = t("Report a problem with this machine", "Signaler un problème sur cette machine");

  return (
    <div className="relative overflow-x-clip">
      <div className="relative mx-auto flex min-h-dvh max-w-6xl flex-col">
      <Light level={level} className="top-40 left-1/2 h-[24rem] w-[min(46rem,120%)] -translate-x-1/2 lg:top-48 lg:left-[32%] lg:h-[28rem]" />
      <PageHeader>
        <LanguageChoice />
      </PageHeader>
      <main className={`relative grid flex-1 content-start gap-x-10 gap-y-6 px-5 sm:px-8 lg:grid-cols-[minmax(0,1.3fr)_minmax(21rem,0.7fr)] ${viewer === "customer" ? "pb-36 lg:pb-12" : "pb-12"}`}>
        <section className="flex min-w-0 flex-col">
          <div className="animate-rise">
            <p className="text-lg text-muted">{view.customer}</p>
            <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">
              {machine.name[language]} {machine.brand}
            </h1>
            <p className="mt-2 text-lg text-muted">{machine.model}</p>
          </div>
          <MachineViewer type={machine.name.en} facts={facts} hint={t("Drag to turn", "Glissez pour tourner")} loadingText={t("Drawing the machine…", "Dessin de la machine…")} />
        </section>

        <aside className="flex min-w-0 flex-col gap-5 lg:pt-4">
          <Choice
            label={t("Who is looking", "Qui regarde")}
            options={[
              { value: "customer", text: t("Customer", "Client") },
              { value: "technician", text: t("Technician", "Technicien") },
            ]}
            value={viewer}
            onChange={setChosen}
          />
          {viewer === "customer" ? (
            <Card key="customer" className="flex animate-rise flex-col gap-5">
              <div className="flex items-start gap-4">
                <span className="grid size-12 shrink-0 place-items-center rounded-full bg-surface">
                  <Icon name="calendar" />
                </span>
                <div>
                  <p className="text-base text-muted">{t("Next visit", "Prochaine visite")}</p>
                  {nextVisit ? (
                    <>
                      <p className="text-2xl font-medium tracking-tight first-letter:uppercase">{longDate(nextVisit.date, language)}</p>
                      <p className="text-lg">{slotText(nextVisit.slot, language)}</p>
                    </>
                  ) : (
                    <p className="text-xl font-medium tracking-tight">{t("No visit planned for this machine.", "Aucune visite prévue pour cette machine.")}</p>
                  )}
                </div>
              </div>
              <div className="max-lg:hidden">
                <ButtonLink href={reportHref} className="min-h-16 w-full">
                  <Icon name="phone" />
                  {reportText}
                </ButtonLink>
              </div>
              <p className="text-muted">{t("Brévane's assistant answers straight away. It already knows this machine.", "L'assistant de Brévane répond tout de suite. Il connaît déjà cette machine.")}</p>
            </Card>
          ) : (
            <div key="technician" className="flex flex-col gap-4">
              {failed ? (
                <div className="flex flex-col gap-3">
                  <Notice>{t("The machine's history could not be loaded.", "L'historique de la machine n'a pas pu être chargé.")}</Notice>
                  <button type="button" onClick={retry} className="press min-h-11 self-start rounded-full px-4 text-accent underline-offset-4 hover:underline">
                    {t("Try again", "Réessayer")}
                  </button>
                </div>
              ) : details ? (
                <TechnicianDetails details={details} language={language} t={t} />
              ) : (
                <p role="status" className="flex items-center gap-4 py-6 text-muted">
                  <Snowflake size={36} turn />
                  {t("Loading the history…", "Chargement de l'historique…")}
                </p>
              )}
              {technicianId && (
                <ButtonLink look="secondary" href={`/route/${encodeURIComponent(technicianId)}`} className="w-full">
                  <Icon name="back" />
                  {t("Back to my next stop", "Retour à mon prochain arrêt")}
                </ButtonLink>
              )}
            </div>
          )}
        </aside>
      </main>

      </div>
      {viewer === "customer" && (
        <div className="glass fixed inset-x-3 bottom-3 z-30 rounded-full p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] lg:hidden">
          <ButtonLink href={reportHref} className="min-h-16 w-full px-5 text-center text-base leading-tight sm:text-lg">
            <Icon name="phone" />
            {reportText}
          </ButtonLink>
        </div>
      )}
    </div>
  );
}
