"use client";

import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import { useLanguage } from "@/lib/use-language";
import type { PartPlace, StopView } from "./views";

type T = (english: string, french: string) => string;

/** One fact of the stop: its icon tile first, so the eye finds it before reading. */
function Row({ icon, tone = "plain", label, children, className = "" }: { icon: Parameters<typeof IconBadge>[0]["name"]; tone?: Tone; label: string; children: ReactNode; className?: string }) {
  return (
    <div className={`flex items-start gap-3.5 ${className}`}>
      <IconBadge name={icon} tone={tone} />
      <div className="min-w-0 flex-1 pt-0.5">
        <p className="sr-only">{label}</p>
        {children}
      </div>
    </div>
  );
}

const STRONG: Record<Tone, string> = { lost: "text-lost", wait: "text-wait", kept: "text-kept", live: "text-live", plain: "text-ink" };

/** A state word on a soft block: white, so it stands out from the block it sits on. */
function StateWord({ tone, icon, children }: { tone: Tone; icon: Parameters<typeof Icon>[0]["name"]; children: ReactNode }) {
  return (
    <span className={`inline-flex min-h-8 items-center gap-1.5 rounded-full bg-page px-3 py-1 text-sm font-medium whitespace-nowrap ${STRONG[tone]}`}>
      <Icon name={icon} size={16} className="stroke-2" />
      {children}
    </span>
  );
}

/** A fact that carries a state: the whole row sits on its state's soft colour, with its word. */
function StateBlock({ tone, icon, label, tag, children }: { tone: Tone; icon: Parameters<typeof IconBadge>[0]["name"]; label: string; tag?: ReactNode; children: ReactNode }) {
  const soft = { lost: "bg-lost-soft", wait: "bg-wait-soft", kept: "bg-kept-soft", live: "bg-live-soft", plain: "bg-surface" }[tone];
  return (
    <div className={`-mx-2 flex items-start gap-3.5 rounded-block p-3 ${soft}`}>
      {/* The same tile as elsewhere, in white, so it stands out from the block's own colour. */}
      <span className={`grid size-12 shrink-0 place-items-center rounded-block bg-page ${STRONG[tone]}`}>
        <Icon name={icon} size={24} />
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex min-h-8 flex-wrap items-center justify-between gap-x-3 gap-y-1">
          <p className="text-sm font-medium text-ink">{label}</p>
          {tag}
        </div>
        {children}
      </div>
    </div>
  );
}

/** Where the part is, in today's exact sentences, and what that means: ready, to pick up, or missing. */
function partState(part: PartPlace, t: T): { tone: Tone; word: string; icon: "check" | "hourglass" | "alert"; where: string } {
  if (part.inVan > 0) return { tone: "kept", word: t("Ready", "Prête"), icon: "check", where: t("In your van", "Dans votre camion") };
  if (part.arrivedForThisJob)
    return {
      tone: "kept",
      word: t("Ready", "Prête"),
      icon: "check",
      where: t("Arrived for this job: pick it up at the warehouse", "Arrivée pour ce dépannage : à prendre au dépôt"),
    };
  if (part.warehouse > 0)
    return { tone: "wait", word: t("To pick up", "À récupérer"), icon: "hourglass", where: t(`Not in your van. ${part.warehouse} at the warehouse`, `Pas dans votre camion. ${part.warehouse} au dépôt`) };
  if (part.otherBranch > 0)
    return {
      tone: "wait",
      word: t("To pick up", "À récupérer"),
      icon: "hourglass",
      where: t(`Not in your van or the warehouse. ${part.otherBranch} in ${part.otherBranchName}`, `Ni dans le camion ni au dépôt. ${part.otherBranch} à ${part.otherBranchName}`),
    };
  return { tone: "lost", word: t("Missing", "Manquante"), icon: "alert", where: t("Out of stock everywhere", "En rupture partout") };
}

function Bring({ part }: { part: PartPlace }) {
  const { language, t } = useLanguage();
  const state = partState(part, t);
  return (
    <StateBlock
      tone={state.tone}
      icon="box"
      label={t("Bring", "À prendre")}
      tag={
        <StateWord tone={state.tone} icon={state.icon}>
          {state.word}
        </StateWord>
      }
    >
      <p className="mt-1 text-2xl leading-tight font-medium text-pretty">{part.name[language]}</p>
      <p className={`mt-1 text-lg text-pretty ${STRONG[state.tone]}`}>{state.where}</p>
    </StateBlock>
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
  if (answer === "keep")
    return (
      <StateBlock tone="kept" icon="check" label={t("Office", "Bureau")} tag={<StateWord tone="kept" icon="check">{t("Trip needed", "Passage nécessaire")}</StateWord>}>
        <p className="mt-1 text-lg text-pretty">{t("The office checked: the trip is needed.", "Le bureau a vérifié : le passage est nécessaire.")}</p>
      </StateBlock>
    );
  if (answer === "already_done")
    return (
      <div role="alert">
        <StateBlock tone="lost" icon="alert" label={t("Office", "Bureau")} tag={<StateWord tone="lost" icon="alert">{t("Already done", "Déjà faite")}</StateWord>}>
          <p className="mt-1 text-lg text-pretty text-lost">
            {t("The office confirmed this repair is already done. Call them before you go.", "Le bureau confirme que la réparation est déjà faite. Appelez-le avant de partir.")}
          </p>
        </StateBlock>
      </div>
    );
  return (
    <StateBlock tone="wait" icon="alert" label={t("Check first", "À vérifier")} tag={<StateWord tone="wait" icon="hourglass">{t("To confirm", "À confirmer")}</StateWord>}>
      <p className="mt-1 text-lg text-pretty">
        {done.invoiced
          ? t(`This repair may already be done: return visit on ${day}, invoiced.`, `Cette réparation est peut-être déjà faite : retour le ${day}, facturé.`)
          : t(`This repair may already be done: return visit on ${day}.`, `Cette réparation est peut-être déjà faite : retour le ${day}.`)}{" "}
        {t("Check with the office before you go.", "Vérifiez avec le bureau avant de partir.")}
      </p>
      {stop.suggestion?.kind === "leak_check" && stop.machine && (
        <p className="mt-2 text-lg text-pretty text-muted">
          {t(
            `If the office confirms, use this slot for the leak check on the ${stop.machine.name.en.toLowerCase()}.`,
            `Si le bureau confirme, gardez ce créneau pour le contrôle d'étanchéité : ${stop.machine.name.fr.toLowerCase()}.`,
          )}
        </p>
      )}
    </StateBlock>
  );
}

function CustomerSaid({ stop }: { stop: StopView }) {
  const { language, t } = useLanguage();
  return (
    <Row icon="chat" label={t("The customer said", "Le client a dit")}>
      <p aria-hidden className="text-sm font-medium text-muted">
        {t("The customer said", "Le client a dit")}
      </p>
      <blockquote lang="fr" className="mt-0.5 text-lg text-pretty">
        “{stop.customerWords}”
      </blockquote>
      {language === "en" &&
        (stop.customerWordsInEnglish ? (
          <p className="mt-1 text-lg text-pretty text-muted">“{stop.customerWordsInEnglish}”</p>
        ) : (
          <p className="mt-1 text-sm text-muted">The translation is not available right now.</p>
        ))}
    </Row>
  );
}

/** The time: very large thin figures, "13:30 – 15:30". */
const slotFigures = (slot: string) => slot.replace("-", " – ");

/** Everything the technician needs for the stop in focus, from the slot down to what to bring. No row without its data. */
export function FocusStop({ stop, answer, compact = false }: { stop: StopView; answer: "keep" | "already_done" | null; compact?: boolean }) {
  const { language, t } = useLanguage();
  const machine = stop.machine;
  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-col gap-3">
        <div className="flex items-center gap-3">
          <IconBadge name="clock" tone="live" size="sm" />
          <p className={`figure ${compact ? "text-2xl" : "text-4xl max-[359px]:text-2xl"} font-light tracking-tight whitespace-nowrap`}>
            <span className="sr-only">{t("Time", "Horaire")} </span>
            {slotFigures(stop.slot)}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          {stop.urgent && (
            <Tag tone="lost" icon="alert">
              {t("Urgent", "Urgent")}
            </Tag>
          )}
          <Tag>{stop.reason[language]}</Tag>
        </div>
      </div>
      <h1 className={`${compact ? "text-2xl" : "text-3xl"} leading-tight font-medium tracking-tight text-balance`}>{stop.customer}</h1>
      {!compact && (
        <>
          {stop.address && (
            <a
              href={stop.directionsUrl}
              target="_blank"
              rel="noreferrer"
              className="press group -mx-2 -my-1 flex min-h-14 items-center gap-3.5 rounded-block px-2 py-1 hover:bg-live-soft"
            >
              <IconBadge name="pin" tone="live" />
              <span className="min-w-0 flex-1 text-lg text-pretty text-live underline-offset-4 group-hover:underline">
                <span className="sr-only">{t("Directions to", "Itinéraire vers")} </span>
                {stop.address}
              </span>
              <Icon name="arrow" size={22} className="text-live" />
            </a>
          )}
          {stop.partToBring && <Bring part={stop.partToBring} />}
          {stop.colleagueWithPart && (
            <StateBlock tone="live" icon="user" label={t("A colleague has it", "Un collègue l'a")}>
              <p className="mt-1 text-lg text-pretty">
                {t(
                  `${stop.colleagueWithPart.firstName} (${stop.colleagueWithPart.technicianId}) has it in their van and works in ${stop.colleagueWithPart.area} today.`,
                  `${stop.colleagueWithPart.firstName} (${stop.colleagueWithPart.technicianId}) l'a dans son camion et travaille ${frenchArea(stop.colleagueWithPart.area)} aujourd'hui.`,
                )}
              </p>
            </StateBlock>
          )}
          {stop.mayBeDone && <MayBeDone stop={stop} answer={answer} />}
          {machine && (
            <Row icon="cold" label={t("Machine", "Machine")}>
              <p className="text-lg text-pretty">
                {machine.name[language]} · {machine.brand}
              </p>
              <p className="text-lg text-muted">
                {machine.place[language]}
                {machine.installedYear && ` · ${t(`installed ${machine.installedYear}`, `installée en ${machine.installedYear}`)}`}
              </p>
            </Row>
          )}
          {stop.customerWords && <CustomerSaid stop={stop} />}
        </>
      )}
    </div>
  );
}
