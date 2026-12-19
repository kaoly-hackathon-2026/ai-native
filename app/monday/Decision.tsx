import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { IconBadge, Tag } from "@/components/ui/Tag";
import type { MondayPoint } from "@/lib/followups/monday";
import { LOOKS } from "./looks";

/** One decision of the message: the amount and its sentence, what to decide, what the team believes against the exports, and the calculation. */
export function Decision({ point, index }: { point: MondayPoint; index: number }) {
  const look = LOOKS[point.id];
  return (
    <article id={point.id} aria-labelledby={`${point.id}-amount`} className="@container card scroll-mt-6 flex flex-col gap-7 p-6 sm:p-9">
      <p className="flex items-center gap-3">
        <span aria-label={`Decision ${index}`} className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-sm font-medium text-on-ink">
          {index}
        </span>
        <IconBadge name={look.icon} tone={look.tone} size="sm" />
        <Tag tone={look.tone}>{look.tag}</Tag>
      </p>

      <h2 id={`${point.id}-amount`} className="flex flex-col gap-3 @2xl:flex-row @2xl:items-end @2xl:gap-6">
        <span className={`figure shrink-0 text-[clamp(3.25rem,14cqw,6rem)] font-extralight! ${look.text}`}>{point.amount}</span>{" "}
        <span className="max-w-sm text-xl leading-snug text-ink @2xl:pb-1.5">{point.headline}</span>
      </h2>

      <div className={`flex flex-col gap-4 rounded-block p-5 sm:p-6 ${look.soft}`}>
        <div className="flex flex-col gap-1">
          <span className={`text-sm font-medium ${look.text}`}>What you decide</span>
          <p className="text-lg text-ink">{point.decision}</p>
        </div>
        <ButtonLink href={look.action.href} look="secondary" className="self-start">
          {look.action.label}
          <Icon name="arrow" size={20} />
        </ButtonLink>
      </div>

      {point.belief && <Belief belief={point.belief} />}

      <details className="group border-t border-line pt-4">
        <summary className="press inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full pr-4 text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          <Icon name="arrow" size={18} className="transition-transform duration-200 group-open:rotate-90" />
          How this is calculated
        </summary>
        <div className="mt-3 flex animate-rise flex-col gap-3 border-l-2 border-line pl-5">
          <ul className="flex list-disc flex-col gap-2 pl-4 marker:text-muted">
            {point.calculation.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          <p className="text-muted">Source: {point.source}.</p>
        </div>
      </details>
    </article>
  );
}

/** What someone at Brévane believes, facing what the exports say, joined by a thin line. */
function Belief({ belief }: { belief: NonNullable<MondayPoint["belief"]> }) {
  return (
    <figure className="grid gap-4 @2xl:grid-cols-[minmax(0,1fr)_4rem_minmax(0,1fr)] @2xl:items-start @2xl:gap-0 border-t border-line pt-7">
      <blockquote className="flex flex-col gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-muted">
          <Icon name="chat" size={18} />
          {belief.who} said
        </span>
        <q className="text-2xl leading-snug text-muted">{belief.said}</q>
      </blockquote>
      <span aria-hidden className="flex items-center gap-0 pl-3 text-muted @2xl:mt-9 @2xl:pl-0">
        <span className="grid size-8 shrink-0 place-items-center rounded-full border border-line bg-page @2xl:mx-auto">
          <Icon name="arrow" size={16} className="rotate-90 @2xl:rotate-0" />
        </span>
      </span>
      <figcaption className="flex flex-col gap-2">
        <span className="flex items-center gap-2 text-sm font-medium text-ink">
          <Icon name="doc" size={18} />
          The exports say
        </span>
        <span className="text-2xl leading-snug text-ink">{belief.exports}</span>
      </figcaption>
    </figure>
  );
}
