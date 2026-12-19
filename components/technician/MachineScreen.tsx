"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { longDate, slotText } from "@/lib/format";
import { useLanguage } from "@/lib/use-language";
import { TECHNICIAN_KEY } from "./technician-key";
import type { CustomerMachineView, MachineWarranty, PartPlace, TechnicianMachineView } from "./views";

type Viewer = "customer" | "technician";

const noSubscription = () => () => {};

function partWhere(part: PartPlace, t: (en: string, fr: string) => string) {
  if (part.inVan > 0) return t(`${part.inVan} in your van`, `${part.inVan} dans votre camion`);
  if (part.warehouse > 0) return t(`${part.warehouse} at the warehouse`, `${part.warehouse} au dépôt`);
  if (part.otherBranch > 0) return t(`${part.otherBranch} in ${part.otherBranchName}`, `${part.otherBranch} à ${part.otherBranchName}`);
  return t("Out of stock", "En rupture");
}

/** "27 June 2025": a warranty end can be years away, so the year is always shown. */
const dayWithYear = (date: string, language: "en" | "fr") =>
  new Intl.DateTimeFormat(language === "fr" ? "fr-FR" : "en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(date));

function warrantyText(warranty: MachineWarranty, language: "en" | "fr", t: (en: string, fr: string) => string) {
  const { manufacturer } = warranty;
  if (warranty.status === "running")
    return t(`Parts under ${manufacturer} warranty until ${dayWithYear(warranty.endsOn, language)}`, `Pièces sous garantie ${manufacturer} jusqu'au ${dayWithYear(warranty.endsOn, language)}`);
  if (warranty.status === "ended")
    return t(`${manufacturer} warranty ended on ${dayWithYear(warranty.endsOn, language)}`, `Garantie ${manufacturer} terminée le ${dayWithYear(warranty.endsOn, language)}`);
  if (warranty.reason === "no_installation_date")
    return t("No installation date: the warranty cannot be checked", "Pas de date d'installation : la garantie ne peut pas être vérifiée");
  return t(`No ${manufacturer} warranty on record`, `Aucune garantie ${manufacturer} connue`);
}

function TechnicianDetails({ token, technicianId }: { token: string; technicianId: string | null }) {
  const { language, t } = useLanguage();
  const [details, setDetails] = useState<TechnicianMachineView | null>(null);
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    const query = technicianId ? `?technician=${encodeURIComponent(technicianId)}` : "";
    const stop = new AbortController();
    fetch(`/m/${encodeURIComponent(token)}/technician${query}`, { signal: stop.signal })
      .then((response) => (response.ok ? response.json() : Promise.reject(new Error("failed"))))
      .then((body: TechnicianMachineView) => setDetails(body))
      .catch(() => !stop.signal.aborted && setFailed(true));
    return () => stop.abort();
  }, [token, technicianId, attempt]);

  if (failed)
    return (
      <div className="flex flex-col gap-3">
        <Notice>{t("The machine's history could not be loaded.", "L'historique de la machine n'a pas pu être chargé.")}</Notice>
        <button
          type="button"
          onClick={() => {
            setFailed(false);
            setAttempt((n) => n + 1);
          }}
          className="min-h-11 self-start text-accent underline-offset-4 hover:underline"
        >
          {t("Try again", "Réessayer")}
        </button>
      </div>
    );
  if (!details) return <p role="status" className="text-muted">{t("Loading the history…", "Chargement de l'historique…")}</p>;

  return (
    <div className="flex flex-col gap-8">
      <div className="flex flex-col gap-1">
        <p className="text-xl">{details.contract[language]}</p>
        <p className="text-lg text-muted">{warrantyText(details.warranty, language, t)}</p>
      </div>
      {details.usualParts.length > 0 && (
        <section>
          <h2 className="text-base text-muted">{t("Parts already fitted on it", "Pièces déjà posées dessus")}</h2>
          <ul>
            {details.usualParts.map((part) => (
              <li key={part.name.en} className="flex items-baseline justify-between gap-4 border-b border-line py-3 last:border-b-0">
                <span>
                  {part.name[language]}
                  {part.underWarranty && <span className="block text-base text-muted">{t("Under warranty if replaced today", "Sous garantie si remplacée aujourd'hui")}</span>}
                </span>
                <span className="text-muted">{partWhere(part, t)}</span>
              </li>
            ))}
          </ul>
        </section>
      )}
      <section>
        <h2 className="text-base text-muted">{t("Last visits", "Dernières visites")}</h2>
        {details.history.length === 0 ? (
          <p className="py-3">{t("No visit recorded on this machine.", "Aucune visite enregistrée sur cette machine.")}</p>
        ) : (
          <ul>
            {details.history.map((visit, i) => (
              <li key={i} className="flex flex-col gap-1 border-b border-line py-4 last:border-b-0">
                <p className="flex flex-wrap gap-x-2">
                  <span className="font-medium">{visit.date ? longDate(visit.date, language) : t("Date unknown", "Date inconnue")}</span>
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
          </ul>
        )}
      </section>
    </div>
  );
}

/** The page behind a machine's label: what the customer needs, or, for a technician, what to know before opening it. */
export function MachineScreen({ view }: { view: CustomerMachineView }) {
  const { language, t } = useLanguage();
  const technicianId = useSyncExternalStore(noSubscription, () => localStorage.getItem(TECHNICIAN_KEY), () => null);
  const [chosen, setChosen] = useState<Viewer | null>(null);
  const viewer: Viewer = chosen ?? (technicianId ? "technician" : "customer");
  const { machine } = view;

  return (
    <div className="mx-auto flex min-h-dvh max-w-xl flex-col">
      <PageHeader>
        <LanguageChoice />
      </PageHeader>
      <main className="flex flex-1 flex-col gap-8 px-5 pb-10">
        <Choice
          label={t("Who is looking", "Qui regarde")}
          options={[
            { value: "customer", text: t("Customer", "Client") },
            { value: "technician", text: t("Technician", "Technicien") },
          ]}
          value={viewer}
          onChange={setChosen}
        />
        <div>
          <p className="text-lg text-muted">{view.customer}</p>
          <h1 className="text-4xl font-medium tracking-tight text-balance">
            {machine.name[language]} {machine.brand}
          </h1>
          <p className="mt-1 text-lg text-muted">
            {machine.model} · {machine.place[language]}
            {machine.installedYear && ` · ${t(`since ${machine.installedYear}`, `depuis ${machine.installedYear}`)}`}
          </p>
        </div>
        {viewer === "customer" ? (
          <>
            <p className="text-xl">
              {view.nextVisit
                ? t(
                    `Next visit: ${longDate(view.nextVisit.date, language)}, ${slotText(view.nextVisit.slot, language)}.`,
                    `Prochaine visite : ${longDate(view.nextVisit.date, language)}, ${slotText(view.nextVisit.slot, language)}.`,
                  )
                : t("No visit planned for this machine.", "Aucune visite prévue pour cette machine.")}
            </p>
            <ButtonLink href={`/call?machine=${encodeURIComponent(machine.token)}`} className="min-h-20 w-full text-xl">
              {t("Report a problem with this machine", "Signaler un problème sur cette machine")}
            </ButtonLink>
          </>
        ) : (
          <>
            <TechnicianDetails token={machine.token} technicianId={technicianId} />
            {technicianId && (
              <ButtonLink look="secondary" href={`/route/${encodeURIComponent(technicianId)}`} className="w-full">
                {t("Back to my next stop", "Retour à mon prochain arrêt")}
              </ButtonLink>
            )}
          </>
        )}
      </main>
    </div>
  );
}
