"use client";

import { useEffect, useState, useSyncExternalStore, type ReactNode } from "react";
import { MachineViewer, type MachineFact } from "@/components/machine/MachineViewer";
import { ButtonLink } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { Icon, type IconName } from "@/components/ui/Icon";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Snowflake } from "@/components/ui/Snowflake";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import { longDate, slotText } from "@/lib/format";
import { play } from "@/lib/sound";
import { recall } from "@/lib/storage";
import { useLanguage, type Language } from "@/lib/use-language";
import { dateWithYear } from "./dates";
import { TECHNICIAN_KEY } from "./technician-key";
import type { CustomerMachineView, PartPlace, TechnicianMachineView, Words } from "./views";

type Viewer = "customer" | "technician";
type T = (english: string, french: string) => string;

const noSubscription = () => () => {};

/** "12 Nov 2026": short enough for a label pinned to the machine. */
const shortDate = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(date));

/** "Tue 1 Dec": the day of a visit that is coming. */
const comingDay = (date: string, language: Language) =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { weekday: "short", day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(date));

/** Where a part is, and what that means for the next trip: the same tones as "Bring" on the next stop. */
function partWhere(part: PartPlace, t: T): { tone: Tone; icon: IconName; text: string } {
  if (part.inVan > 0) return { tone: "kept", icon: "check", text: t(`${part.inVan} in your van`, `${part.inVan} dans votre camion`) };
  if (part.warehouse > 0) return { tone: "wait", icon: "hourglass", text: t(`${part.warehouse} at the warehouse`, `${part.warehouse} au dépôt`) };
  if (part.otherBranch > 0) return { tone: "wait", icon: "hourglass", text: t(`${part.otherBranch} in ${part.otherBranchName}`, `${part.otherBranch} à ${part.otherBranchName}`) };
  return { tone: "lost", icon: "alert", text: t("Out of stock", "En rupture") };
}

/** "Fixed" is done; anything still open waits for someone. */
const outcomeTone = (outcome: Words): Tone => (outcome.en === "Fixed" ? "kept" : outcome.en === "Customer absent" ? "plain" : "wait");
const outcomeIcon = (outcome: Words): IconName => (outcome.en === "Fixed" ? "check" : outcome.en === "Customer absent" ? "user" : "hourglass");

/** An active contract covers; a lapsed one is a contract to win back; none is just a fact. */
const contractTone = (contract: Words): Tone => (contract.en === "No contract" ? "plain" : contract.en.startsWith("No contract") ? "wait" : "kept");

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

/** A floating white panel: one subject, its icon tile, its title. */
function Panel({ icon, tone = "plain", title, children }: { icon: IconName; tone?: Tone; title: string; children: ReactNode }) {
  return (
    <section className="card animate-rise p-5 sm:p-6">
      <h2 className="flex items-center gap-3 text-sm font-medium text-muted">
        <IconBadge name={icon} tone={tone} size="sm" />
        {title}
      </h2>
      <div className="mt-4">{children}</div>
    </section>
  );
}

/** The next visit, as a ticket the customer keeps: the day and the slot, large. */
function VisitTicket({ view }: { view: CustomerMachineView }) {
  const { language, t } = useLanguage();
  const { nextVisit, lastVisit } = view;
  return (
    <section className="card relative animate-rise overflow-hidden">
      <div className="flex items-start gap-4 p-5 sm:p-6">
        <IconBadge name="calendar" tone={nextVisit ? "live" : "plain"} />
        <div className="min-w-0">
          <p className="text-sm font-medium text-muted">{t("Next visit", "Prochaine visite")}</p>
          {nextVisit ? (
            <>
              <p className="mt-1 text-3xl font-medium tracking-tight text-balance first-letter:uppercase">{longDate(nextVisit.date, language)}</p>
              <p className="figure mt-2 text-3xl font-light text-live">{slotText(nextVisit.slot, language)}</p>
            </>
          ) : (
            <p className="mt-1 text-2xl font-medium tracking-tight text-balance">{t("No visit planned for this machine.", "Aucune visite prévue pour cette machine.")}</p>
          )}
        </div>
      </div>
      {/* The tear line of a ticket: two notches and a dotted cut. */}
      <div aria-hidden className="relative h-0 border-t-2 border-dashed border-line">
        <span className="absolute -top-3 -left-3 size-6 rounded-full bg-surface" />
        <span className="absolute -top-3 -right-3 size-6 rounded-full bg-surface" />
      </div>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-2 px-5 py-4 text-lg sm:px-6">
        <span className="text-muted">{t("Last visit", "Dernière visite")}</span>
        {lastVisit ? (
          <>
            <span>{shortDate(lastVisit.date, language)}</span>
            <Tag tone={outcomeTone(lastVisit.outcome)} icon={outcomeIcon(lastVisit.outcome)}>
              {lastVisit.outcome[language]}
            </Tag>
          </>
        ) : (
          <span>{t("None on record", "Aucune enregistrée")}</span>
        )}
      </div>
    </section>
  );
}

function TechnicianDetails({ details }: { details: TechnicianMachineView }) {
  const { language, t } = useLanguage();
  const warranty = details.warranty;
  return (
    <div className="flex flex-col gap-4">
      <Panel icon="shield" tone={contractTone(details.contract) === "kept" || warranty?.running ? "kept" : "plain"} title={t("Contract and warranty", "Contrat et garantie")}>
        <div className="flex flex-wrap gap-2">
          <Tag tone={contractTone(details.contract)} icon={contractTone(details.contract) === "kept" ? "shield" : "doc"}>
            {details.contract[language]}
          </Tag>
        </div>
        {warranty && (
          <div className="mt-4 flex flex-col items-start gap-2">
            {warranty.running ? (
              <Tag tone="kept" icon="check">
                {t("Under warranty", "Sous garantie")}
              </Tag>
            ) : (
              <Tag>{t("No warranty", "Hors garantie")}</Tag>
            )}
            <p className="text-lg text-pretty">
              {warranty.running
                ? t(
                    `${warranty.manufacturer} warranty on parts until ${dateWithYear(warranty.endsOn, language)}`,
                    `Garantie ${warranty.manufacturer} sur les pièces jusqu'au ${dateWithYear(warranty.endsOn, language)}`,
                  )
                : t(`${warranty.manufacturer} warranty ended on ${dateWithYear(warranty.endsOn, language)}`, `Garantie ${warranty.manufacturer} terminée le ${dateWithYear(warranty.endsOn, language)}`)}
            </p>
          </div>
        )}
      </Panel>

      {details.usualParts.length > 0 && (
        <Panel icon="box" title={t("Parts already fitted on it", "Pièces déjà posées dessus")}>
          <ul className="flex flex-col gap-2">
            {details.usualParts.map((part) => {
              const where = partWhere(part, t);
              return (
                <li key={part.name.en} className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-block bg-surface px-4 py-3">
                  <span className="text-lg font-medium text-pretty">{part.name[language]}</span>
                  <Tag tone={where.tone} icon={where.icon}>
                    {where.text}
                  </Tag>
                </li>
              );
            })}
          </ul>
        </Panel>
      )}

      <Panel icon="route" tone="live" title={t("Last visits", "Dernières visites")}>
        {details.history.length === 0 ? (
          <p className="text-lg">{t("No visit recorded on this machine.", "Aucune visite enregistrée sur cette machine.")}</p>
        ) : (
          <ol className="flex flex-col">
            {details.history.map((visit, i) => (
              <li key={i} className="relative grid grid-cols-[1.5rem_1fr] gap-x-3 pb-6 last:pb-0">
                {/* The machine's own route through time: a thin blue line, newest first. */}
                {i < details.history.length - 1 && <span aria-hidden className="absolute top-3 bottom-0 left-[calc(0.75rem-1.5px)] w-[3px] rounded-full bg-live/30" />}
                <span aria-hidden className={`relative mt-1 size-4 justify-self-center rounded-full ${i === 0 ? "bg-live ring-4 ring-live-soft" : "border-[3px] border-live bg-page"}`} />
                <div className="min-w-0">
                  <p className="flex flex-wrap items-center gap-x-3 gap-y-2">
                    <span className="text-lg font-medium">{visit.date ? dateWithYear(visit.date, language) : t("Date unknown", "Date inconnue")}</span>
                    <Tag tone={outcomeTone(visit.outcome)} icon={outcomeIcon(visit.outcome)}>
                      {visit.outcome[language]}
                    </Tag>
                  </p>
                  <p className="mt-1 text-lg text-muted">{visit.reason[language]}</p>
                  {visit.frenchReport && (
                    <p lang="fr" className="mt-1 text-lg text-pretty">
                      “{visit.frenchReport}”
                    </p>
                  )}
                  {visit.parts.length > 0 && (
                    <p className="mt-2 flex items-start gap-2 text-lg text-pretty">
                      <Icon name="box" size={20} className="mt-1 text-muted" />
                      {visit.parts.map((part) => part[language]).join(", ")}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ol>
        )}
      </Panel>
    </div>
  );
}

/** The page behind a machine's label: the machine itself, turning, with what the customer needs or what a technician must know before opening it. */
export function MachineScreen({ view }: { view: CustomerMachineView }) {
  const { language, t } = useLanguage();
  const technicianId = useSyncExternalStore(noSubscription, () => recall(TECHNICIAN_KEY), () => null);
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
    part ? { anchor: "base", label: t("Part fitted before", "Pièce déjà posée"), value: `${part.name[language]} · ${partWhere(part, t).text}` } : customerFacts[2]!,
    details.warranty
      ? {
          anchor: "front",
          label: t("Parts warranty", "Garantie pièces"),
          value: details.warranty.running
            ? t(`Until ${shortDate(details.warranty.endsOn, language)}`, `Jusqu'au ${shortDate(details.warranty.endsOn, language)}`)
            : t(`Ended ${shortDate(details.warranty.endsOn, language)}`, `Terminée le ${shortDate(details.warranty.endsOn, language)}`),
        }
      : customerFacts[1]!.anchor === "plate" && machine.installedYear
        ? { anchor: "front", label: t("In service since", "En service depuis"), value: String(machine.installedYear) }
        : customerFacts[3]!,
  ];
  const facts = viewer === "technician" && technicianFacts ? technicianFacts : customerFacts;
  const reportHref = `/call?machine=${encodeURIComponent(machine.token)}`;

  return (
    <div className="relative min-h-dvh overflow-x-clip bg-linear-to-b from-surface to-line">
      <div className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col">
        <PageHeader>
          <LanguageChoice />
        </PageHeader>
        <main className={`grid flex-1 content-start gap-x-10 gap-y-5 px-4 sm:px-8 min-[960px]:grid-cols-[minmax(0,1.25fr)_minmax(22rem,0.75fr)] ${viewer === "customer" ? "pb-36" : "pb-12"}`}>
          <section className="flex min-w-0 flex-col">
            <div className="animate-rise px-1">
              <p className="text-lg text-muted">{view.customer}</p>
              <h1 className="text-3xl font-medium tracking-tight text-balance sm:text-4xl">
                {machine.name[language]} {machine.brand}
              </h1>
              <p className="mt-1 text-lg text-muted">
                {machine.model} · {machine.place[language]}
              </p>
            </div>
            <MachineViewer type={machine.name.en} facts={facts} hint={t("Drag to turn", "Glissez pour tourner")} loadingText={t("Drawing the machine…", "Dessin de la machine…")} />
          </section>

          <aside className="flex min-w-0 flex-col gap-4 min-[960px]:pt-4">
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
              <div key="customer" className="flex flex-col gap-4">
                <VisitTicket view={view} />
                <p className="px-1 text-lg text-pretty text-muted">
                  {t("Brévane's assistant answers straight away. It already knows this machine.", "L'assistant de Brévane répond tout de suite. Il connaît déjà cette machine.")}
                </p>
              </div>
            ) : (
              <div key="technician" className="flex flex-col gap-4">
                {failed ? (
                  <div className="flex flex-col gap-3">
                    <Notice>{t("The machine's history could not be loaded.", "L'historique de la machine n'a pas pu être chargé.")}</Notice>
                    <button type="button" onClick={retry} className="press min-h-14 self-start rounded-full px-5 text-lg text-live underline-offset-4 hover:underline">
                      {t("Try again", "Réessayer")}
                    </button>
                  </div>
                ) : details ? (
                  <TechnicianDetails details={details} />
                ) : (
                  <p role="status" className="flex items-center gap-4 py-6 text-lg text-muted">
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

      {/* The customer's one action, always within reach of a thumb. */}
      {viewer === "customer" && (
        <div className="glass-thin fixed inset-x-0 bottom-0 z-30 rounded-none border-x-0 border-b-0 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <div className="mx-auto flex w-full max-w-[30rem] px-4 pt-3">
            <ButtonLink href={reportHref} className="min-h-16 w-full px-5 text-center text-lg leading-tight">
              <Icon name="phone" />
              {t("Report a problem with this machine", "Signaler un problème sur cette machine")}
            </ButtonLink>
          </div>
        </div>
      )}
    </div>
  );
}
