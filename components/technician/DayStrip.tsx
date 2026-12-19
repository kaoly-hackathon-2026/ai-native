"use client";

import { Icon } from "@/components/ui/Icon";
import { IconBadge } from "@/components/ui/Tag";
import { useLanguage } from "@/lib/use-language";
import type { StopView } from "./views";

/** A small flat van seen from the side, nose to the right: it drives the strip from the depot to the last stop. */
function SideVan() {
  return (
    <svg viewBox="0 0 48 30" width={48} height={30} aria-hidden className="drop-shadow-[0_6px_8px_rgb(10_102_194/0.35)]">
      <path d="M3 7.5a3.5 3.5 0 0 1 3.5-3.5H30l0 0h3.2a4 4 0 0 1 3.3 1.8l5.3 7.8 2.2 1.1a2.5 2.5 0 0 1 1.5 2.3V22a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z" className="fill-live" />
      <path d="M32 7.5h1.4a2 2 0 0 1 1.7.9l3.6 5.6H32z" className="fill-page" />
      <path d="M8 13.5h18" className="stroke-page" strokeWidth={2} strokeLinecap="round" opacity={0.55} />
      <circle cx={12} cy={24} r={4.4} className="fill-ink" />
      <circle cx={12} cy={24} r={1.7} className="fill-page" />
      <circle cx={37} cy={24} r={4.4} className="fill-ink" />
      <circle cx={37} cy={24} r={1.7} className="fill-page" />
    </svg>
  );
}

/**
 * The day at a glance, above "my next stop": a thick blue line from the depot to the last stop, one dot per stop,
 * and the van parked at the dot of the last report sent. It moves on as soon as a report is saved.
 */
export function DayStrip({
  stops,
  reported,
  current,
  onChoose,
}: {
  stops: StopView[];
  reported: ReadonlySet<string>;
  /** The stop to drive to next: the one in focus below, or the first one still to report. */
  current: StopView | null;
  onChoose: (id: string) => void;
}) {
  const { t } = useLanguage();
  const count = stops.length;
  const sent = stops.filter((stop) => reported.has(stop.id)).length;
  const remaining = count - sent;
  // The depot sits at the left end, the last stop at the right end: each report moves the van one dot on.
  const at = (index: number) => (count === 0 ? 0 : ((index + 1) / count) * 100);
  const vanAt = count === 0 ? 0 : (sent / count) * 100;
    const finished = remaining === 0;
  const next = current && !reported.has(current.id) ? current : (stops.find((stop) => !reported.has(stop.id)) ?? null);

  const leftWords =
    remaining === 0
      ? t("No stop left", "Plus d'arrêt")
      : remaining === 1
        ? t("1 stop left", "1 arrêt restant")
        : t(`${remaining} stops left`, `${remaining} arrêts restants`);

  return (
    <section data-tour="route-strip" aria-label={t("Your day", "Votre journée")} className="card relative px-4 pt-4 pb-4 shadow-float sm:px-5">
      <div className="flex items-baseline justify-between gap-3">
        <p className="text-2xl font-medium tracking-tight" aria-live="polite">
          {leftWords}
        </p>
        <p className="text-sm font-medium text-muted tabular-nums">
          {t(`${sent} of ${count} sent`, `${sent} sur ${count} envoyés`)}
        </p>
      </div>

      {/* The line: driven in solid blue up to the van, still ahead in pale blue. Green once the day is finished. */}
      <div className="relative mt-2 h-[5.25rem]">
        <div className="absolute inset-x-4 top-[3.25rem] h-2.5 -translate-y-1/2 rounded-full bg-[color-mix(in_srgb,var(--color-live)_22%,var(--color-surface))]" />
        <div
          className={`absolute top-[3.25rem] left-4 h-2.5 -translate-y-1/2 rounded-full transition-[width] duration-[1200ms] ease-[var(--ease-out-soft)] motion-reduce:transition-none ${finished ? "bg-kept" : "bg-live"}`}
          style={{ width: `calc((100% - 2rem) * ${vanAt / 100})` }}
        />
        {/* The depot, where the day starts: a dark cap at the start of the line, named under it. */}
        <span aria-hidden className="absolute top-[3.25rem] left-4 size-3.5 -translate-1/2 rounded-full bg-ink shadow-[0_0_0_3px_var(--color-page)]" />
        <span className="absolute top-[4.25rem] left-4 -translate-x-1/2 text-sm text-muted">
          <Icon name="depot" size={16} className="inline align-[-3px]" />
          <span className="sr-only">{t("Depot", "Dépôt")}</span>
        </span>
        <ol className="contents">
          {stops.map((stop, i) => {
            const done = reported.has(stop.id);
            const focus = !done && stop.id === next?.id;
            const time = stop.slot.slice(0, 5);
            const label = done
              ? t(`${time}, ${stop.customer}: report sent`, `${time}, ${stop.customer} : rapport envoyé`)
              : t(`Show the stop at ${time}, ${stop.customer}`, `Voir l'arrêt de ${time}, ${stop.customer}`);
            const left = `calc(1rem + (100% - 2rem) * ${at(i) / 100})`;
            return (
              <li key={stop.id} aria-current={focus ? "step" : undefined}>
                <button
                  type="button"
                  disabled={done}
                  onClick={() => onChoose(stop.id)}
                  aria-label={label}
                  className="press absolute top-[3.25rem] grid size-11 -translate-1/2 place-items-center rounded-full disabled:cursor-default"
                  style={{ left }}
                >
                  {done ? (
                    <span className="grid size-6 place-items-center rounded-full bg-kept text-on-accent shadow-[0_0_0_3px_var(--color-page)]">
                      <Icon name="check" size={14} className="stroke-[2.6]" />
                    </span>
                  ) : (
                    <span className={`block rounded-full border-live bg-page shadow-[0_0_0_3px_var(--color-page)] ${focus ? "size-6 border-[6px]" : "size-5 border-[4px]"}`} />
                  )}
                </button>
                <span
                  aria-hidden
                  className={`absolute top-[4.25rem] -translate-x-1/2 text-sm tabular-nums ${done ? "text-kept" : focus ? "font-medium text-live" : "text-muted"} ${count > 7 && !focus ? "max-[480px]:hidden" : ""}`}
                  style={{ left }}
                >
                  {time}
                </span>
              </li>
            );
          })}
        </ol>
        {/* The van rides on the line, parked at the last dot it reached. */}
        <span
          aria-hidden
          className="pointer-events-none absolute bottom-[calc(100%-3.25rem+0.3rem)] -translate-x-1/2 transition-[left] duration-[1200ms] ease-[var(--ease-out-soft)] motion-reduce:transition-none"
          style={{ left: `calc(1rem + (100% - 2rem) * ${vanAt / 100})` }}
        >
          <SideVan />
        </span>
      </div>

      {next ? (
        <a
          href={next.directionsUrl}
          target="_blank"
          rel="noreferrer"
          className="press -mx-2 mt-1 flex items-center gap-3 rounded-block px-2 py-2 hover:bg-surface"
        >
          <IconBadge name="pin" tone="live" size="sm" />
          <span className="min-w-0 flex-1">
            <span className="block text-sm font-medium text-muted">
              {t("Next", "Prochain")} · <span className="tabular-nums">{next.slot.slice(0, 5)}</span>
            </span>
            <span className="block text-lg leading-snug text-pretty">{next.address}</span>
          </span>
          <Icon name="route" size={22} className="shrink-0 text-live" />
          <span className="sr-only">{t("Open directions", "Ouvrir l'itinéraire")}</span>
        </a>
      ) : (
        finished && (
          <p className="mt-1 flex items-center gap-3 py-2 text-lg">
            <IconBadge name="check" tone="kept" size="sm" />
            {t("Every report is sent.", "Tous les rapports sont envoyés.")}
          </p>
        )
      )}
    </section>
  );
}
