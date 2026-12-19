"use client";

import Link from "next/link";
import type { LoadLine, LoadPlace, VanLoad } from "@/app/logistics/load";
import { Icon, type IconName } from "@/components/ui/Icon";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { PageHeader } from "@/components/ui/PageHeader";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import { longDate } from "@/lib/format";
import { useLanguage } from "@/lib/use-language";

type Say = (en: string, fr: string) => string;

/** One colour, one message: in the van is kept, the warehouse is where to go, a colleague or the other branch waits for a yes, to order is lost. */
const PLACE: Record<LoadPlace, { tone: Tone; icon: IconName; words: (from: string | null, t: Say) => string }> = {
  in_van: { tone: "kept", icon: "check", words: (_, t) => t("In the van", "Dans le camion") },
  warehouse: { tone: "live", icon: "depot", words: (from, t) => t(`Take from ${from}`, `Prendre à ${from}`) },
  colleague: { tone: "wait", icon: "van", words: (from, t) => t(`In ${from}'s van`, `Dans le camion de ${from}`) },
  other_branch: { tone: "wait", icon: "route", words: (from, t) => t(`Send from ${from}`, `Envoyer depuis ${from}`) },
  to_order: { tone: "lost", icon: "alert", words: (_, t) => t("To order", "À commander") },
};

const STRONG: Record<Tone, string> = { lost: "text-lost", wait: "text-wait", kept: "text-kept", live: "text-live", plain: "text-ink" };

const isTransfer = (line: LoadLine) => line.place === "colleague" || line.place === "other_branch";
const time = (slot: string) => slot.slice(0, 5);

/** A small flat van seen from the side, the technician's name on its body. */
function SideVan({ name }: { name: string }) {
  return (
    <div className="relative w-36 shrink-0" aria-hidden>
      <svg viewBox="0 0 144 78" className="w-full drop-shadow-[0_14px_16px_rgb(40_83_107/0.22)]">
        <path d="M6 16a10 10 0 0 1 10-10h76h12a12 12 0 0 1 10 5.4l15 23 6 3a7 7 0 0 1 4 6.3V60a5 5 0 0 1-5 5H11a5 5 0 0 1-5-5z" className="fill-page stroke-ink" strokeWidth={2} />
        <path d="M98 17h5a6 6 0 0 1 5 2.7l10 16H98z" className="fill-live-soft stroke-ink" strokeWidth={1.5} />
        <path d="M6 48h132" className="stroke-live" strokeWidth={5} />
        <circle cx={34} cy={65} r={11} className="fill-ink" />
        <circle cx={34} cy={65} r={4.5} className="fill-page" />
        <circle cx={110} cy={65} r={11} className="fill-ink" />
        <circle cx={110} cy={65} r={4.5} className="fill-page" />
      </svg>
      <span className="absolute top-[18%] left-[8%] max-w-[58%] truncate text-lg font-medium">{name}</span>
    </div>
  );
}

/** The van's day as dots on a short blue line: one per stop, red ring when urgent. */
function StopsLine({ van }: { van: VanLoad }) {
  const { t } = useLanguage();
  return (
    <ol aria-label={t("Stops of the day", "Arrêts du jour")} className="relative mt-3 flex w-36 items-center justify-between px-1">
      <span aria-hidden className="absolute inset-x-1 top-1/2 h-1.5 -translate-y-1/2 rounded-full bg-live" />
      {van.stops.map((stop) => (
        <li key={stop.id} className="relative" title={`${time(stop.slot)} · ${stop.customer}`}>
          <span className={`block size-4 rounded-full border-4 bg-page shadow-[0_0_0_2px_var(--color-page)] ${stop.urgent ? "border-lost" : "border-live"}`} />
          <span className="sr-only">
            {time(stop.slot)}, {stop.customer}
            {stop.urgent ? `, ${t("urgent", "urgent")}` : ""}
          </span>
        </li>
      ))}
    </ol>
  );
}

function Line({ line }: { line: LoadLine }) {
  const { language, t } = useLanguage();
  const place = PLACE[line.place];
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1.5 py-3">
      <IconBadge name="box" tone={place.tone} size="sm" />
      <span className="min-w-0 flex-1">
        <span className="block text-lg leading-snug font-medium text-pretty">{line.name[language]}</span>
        <span className="block text-sm text-muted">
          {t("For", "Pour")} <span className="tabular-nums">{time(line.slot)}</span> · {line.customer}
          {line.source === "likely" && line.score !== null && (
            <> · {t(`likely, ${Math.round(line.score * 100)}% from the customer's words`, `probable, ${Math.round(line.score * 100)} % d'après les mots du client`)}</>
          )}
        </span>
      </span>
      <span className="flex flex-wrap gap-2">
        {line.urgent && (
          <Tag tone="lost" icon="alert">
            {t("Urgent", "Urgent")}
          </Tag>
        )}
        <Tag tone={place.tone} icon={place.icon}>
          {place.words(line.from, t)}
        </Tag>
      </span>
    </li>
  );
}

function VanCard({ van, first }: { van: VanLoad; first: boolean }) {
  const { t } = useLanguage();
  return (
    <article id={`van-${van.technicianId}`} data-tour={first ? "logistics-van" : undefined} className="card flex scroll-mt-6 flex-col gap-x-6 gap-y-2 p-5 shadow-float sm:flex-row">
      <div className="flex shrink-0 flex-row items-end gap-4 sm:flex-col sm:items-start">
        <div>
          <SideVan name={van.firstName} />
          <StopsLine van={van} />
        </div>
        <p className="text-sm text-muted">
          {van.branch} · {van.stops.length === 1 ? t("1 stop", "1 arrêt") : t(`${van.stops.length} stops`, `${van.stops.length} arrêts`)}
        </p>
      </div>
      <ul className="min-w-0 flex-1 divide-y divide-line">
        {van.lines.map((line) => (
          <Line key={`${line.stopId}-${line.ref}`} line={line} />
        ))}
      </ul>
    </article>
  );
}

/** One lane head: its tone, its count, what it holds, and the first items as links to their van. */
function Lane({
  tone,
  icon,
  title,
  who,
  count,
  sentence,
  items,
}: {
  tone: Tone;
  icon: IconName;
  title: string;
  who: string;
  count: number;
  sentence: string;
  items: { href: string; text: string }[];
}) {
  return (
    <section className="card flex flex-col gap-3 p-5">
      <div className="flex items-center gap-3">
        <IconBadge name={icon} tone={tone} size="sm" />
        <h2 className="flex-1 text-lg font-medium">{title}</h2>
        <Tag tone="plain">{who}</Tag>
      </div>
      <p className="flex items-baseline gap-3">
        <span className={`text-5xl font-light tracking-tight tabular-nums ${STRONG[tone]}`}>{count}</span>
        <span className="text-base text-pretty text-muted">{sentence}</span>
      </p>
      {items.length > 0 && (
        <ul className="flex flex-col gap-1">
          {items.map((item) => (
            <li key={item.href + item.text}>
              <a href={item.href} className="press flex items-center gap-2 rounded-block py-1 text-base hover:text-live">
                <Icon name="arrow" size={16} className="shrink-0 text-muted" />
                <span className="min-w-0 truncate">{item.text}</span>
              </a>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}

/** Rank: vans with something to order, then to transfer, then to fetch, then the rest. */
const weight = (van: VanLoad) =>
  van.lines.some((l) => l.place === "to_order") ? 0 : van.lines.some(isTransfer) ? 1 : van.lines.some((l) => l.place === "warehouse") ? 2 : 3;

export function LoadScreen({ date, vans }: { date: string; vans: VanLoad[] }) {
  const { language, t } = useLanguage();
  const lines = vans.flatMap((van) => van.lines.map((line) => ({ van, line })));
  const transfers = lines.filter(({ line }) => isTransfer(line));
  const orders = lines.filter(({ line }) => line.place === "to_order");
  const loaded = vans.filter((van) => van.lines.length > 0).sort((a, b) => weight(a) - weight(b) || a.firstName.localeCompare(b.firstName));
  const empty = vans.filter((van) => van.lines.length === 0);
  const item = ({ van, line }: (typeof lines)[number]) => ({ href: `#van-${van.technicianId}`, text: `${van.firstName} · ${line.name[language]}` });

  return (
    <div className="min-h-dvh">
      <div className="mx-auto w-full max-w-6xl sm:px-0">
        <PageHeader>
          <LanguageChoice />
        </PageHeader>
      </div>
      <div className="mx-auto flex w-full max-w-6xl flex-col px-4 pb-16 sm:px-8">

        <Link href="/monday" className="press -ml-2 flex items-center gap-1.5 self-start rounded-full px-2 py-2 text-base text-muted hover:text-ink">
          <Icon name="back" size={18} />
          {t("Marion's page", "La page de Marion")}
        </Link>
        <div className="mb-6 flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
          <h1 className="text-4xl font-medium tracking-tight">{t("Load the vans", "Charger les camions")}</h1>
          <p className="text-lg text-muted">
            {t("For", "Pour")} {longDate(date, language)} · {t(`${vans.length} vans out`, `${vans.length} camions sortent`)}
          </p>
        </div>

        <div className="grid grid-cols-[minmax(0,1fr)] gap-4 lg:grid-cols-3">
          <Lane
            tone="kept"
            icon="check"
            title={t("Done by coldflow.ai", "Fait par coldflow.ai")}
            who="Code"
            count={lines.length}
            sentence={t(
              `parts listed for ${loaded.length} vans, each traced to its visit`,
              `pièces listées pour ${loaded.length} camions, chacune reliée à sa visite`,
            )}
            items={[]}
          />
          <Lane
            tone="wait"
            icon="hourglass"
            title={t("For you to approve", "À valider")}
            who={t("A person", "Une personne")}
            count={transfers.length}
            sentence={t("parts to move from a colleague's van or the other branch", "pièces à prendre chez un collègue ou à l'autre agence")}
            items={transfers.slice(0, 3).map(item)}
          />
          <Lane
            tone={orders.some(({ line }) => line.urgent) ? "lost" : "plain"}
            icon="receipt"
            title={t("For you to do", "À faire")}
            who={t("A person", "Une personne")}
            count={orders.length}
            sentence={t("parts no van or warehouse holds: to order", "pièces qu'aucun camion ni entrepôt n'a : à commander")}
            items={orders.slice(0, 3).map(item)}
          />
        </div>

        <h2 className="mt-10 mb-4 text-2xl font-medium tracking-tight">{t("What goes in each van", "Ce qui va dans chaque camion")}</h2>
        <div className="flex flex-col gap-4">
          {loaded.map((van, i) => (
            <VanCard key={van.technicianId} van={van} first={i === 0} />
          ))}
        </div>

        {empty.length > 0 && (
          <p className="mt-6 flex items-start gap-3 text-lg text-pretty">
            <IconBadge name="van" size="sm" />
            <span>
              {t(`${empty.length} vans need nothing beyond their kit: `, `${empty.length} camions n'ont besoin que de leur kit : `)}
              <span className="text-muted">{empty.map((van) => van.firstName).join(", ")}.</span>
            </span>
          </p>
        )}

        <p className="mt-8 flex items-start gap-3 text-base text-pretty text-muted">
          <Icon name="info" size={20} className="mt-0.5 shrink-0" />
          {t(
            "Stock from the 1 December inventory. Known parts come from the planned visits; likely parts from our parts model, run on the customer's words. Nothing is moved or ordered without you.",
            "Stock de l'inventaire du 1er décembre. Pièces connues : visites planifiées ; pièces probables : notre modèle de pièces, sur les mots du client. Rien n'est déplacé ni commandé sans vous.",
          )}
        </p>
      </div>
    </div>
  );
}
