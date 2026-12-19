import { Icon } from "@/components/ui/Icon";
import { Level } from "@/components/ui/Light";
import { IconBadge, Tag } from "@/components/ui/Tag";
import { euros, longDate } from "@/lib/format";
import type { FilmFacts } from "@/lib/replay/story";
import { whole } from "./script";

type Focus = FilmFacts["focus"];

/** A card standing in the scene's world: white, a soft shadow, rising as it appears. */
const CARD = "w-[min(21rem,calc(100vw-2rem))] rounded-card bg-page p-5 shadow-float motion-safe:animate-rise";
const SMALL = "text-sm font-medium text-muted";

/** The customer's words, as the export has them. Then what the assistant makes of them. */
export function CallCard({ facts, step }: { facts: FilmFacts; step: number }) {
  const { call, focus } = facts;
  return (
    <div className={CARD}>
      <div className="flex items-center gap-3">
        <IconBadge name="phone" tone="lost" size="sm" />
        <p className={SMALL}>{focus.customer} · {longDate(call.openedOn)}, {call.at}</p>
      </div>
      <p lang="fr" className="mt-3 text-lg leading-snug">« {call.words} »</p>
      <p className="mt-1 text-base text-muted">{call.meaning}</p>
      <div className="mt-3 flex min-h-8 flex-wrap gap-2">
        {step === 0 && <Tag tone="lost" icon="alert">Breakdown</Tag>}
        {step >= 1 && <Tag tone="kept" icon="check">Logged by the assistant</Tag>}
        {step >= 2 && <Tag tone="wait" icon="calendar">Slot to accept</Tag>}
      </div>
    </div>
  );
}

/** The part of this job, on its way into the van. */
export function PartCard({ facts, step }: { facts: FilmFacts; step: number }) {
  return (
    <div className={CARD}>
      <p className={SMALL}>For van {facts.focus.van}, the evening before</p>
      <div className="mt-3 flex items-center gap-3">
        <IconBadge name="box" tone={step >= 1 ? "kept" : "wait"} />
        <p className="text-xl font-medium tracking-tight">{facts.part.name}</p>
      </div>
      <div className="mt-3 flex min-h-8">{step >= 1 ? <Tag tone="kept" icon="check">In the van</Tag> : <Tag tone="wait" icon="hourglass">To load</Tag>}</div>
    </div>
  );
}

/** The technician speaks; the words appear. */
export function ReportCard({ focus, share, read }: { focus: Focus; share: number; read: boolean }) {
  const words = focus.frenchReport.split(" ");
  const said = words.slice(0, Math.max(1, Math.ceil(words.length * Math.min(share * 1.4, 1)))).join(" ");
  return (
    <div className={CARD}>
      <p className={SMALL}>The technician speaks · {focus.van}</p>
      <div aria-hidden className="mt-3 flex h-8 items-center gap-1">
        {Array.from({ length: 22 }, (_, i) => (
          <span key={i} className="w-1.5 rounded-full bg-live motion-safe:animate-breathe" style={{ height: `${30 + ((i * 37) % 60)}%`, animationDelay: `${(i % 7) * 90}ms` }} />
        ))}
      </div>
      <p lang="fr" className="mt-3 min-h-20 text-lg leading-snug">« {said} »</p>
      <div className="mt-2 flex min-h-8">{read && <Tag tone="kept" icon="check">Part found in the report</Tag>}</div>
    </div>
  );
}

/** The invoice Brévane sent: the labour, and an empty line where the part should be. */
export function SentInvoice({ focus }: { focus: Focus }) {
  return (
    <div className={CARD}>
      <p className={SMALL}>The invoice Brévane sent</p>
      <ul className="mt-3 flex flex-col gap-2 text-lg">
        {focus.sent.map((line) => (
          <li key={line.label} className="flex justify-between gap-4">
            <span>{line.label}</span>
            <span className="tabular-nums">{euros(line.total)}</span>
          </li>
        ))}
        {focus.missing.map((line) => (
          <li key={line.label} className="flex flex-col rounded-block border border-dashed border-lost bg-[repeating-linear-gradient(135deg,var(--color-lost-soft)_0_6px,transparent_6px_12px)] px-3 py-2 text-lost">
            <span>{line.label}</span>
            <span className="text-sm font-medium">Not on the invoice</span>
          </li>
        ))}
      </ul>
      <p className="mt-3 flex items-center justify-between gap-3 border-t border-line pt-3">
        <span className="figure text-4xl text-lost">{euros(focus.invoiced)}</span>
        <Tag tone="lost" icon="receipt">{whole(focus.lost)} never billed</Tag>
      </p>
    </div>
  );
}

/** Our engine's invoice from the same report, line by line, then its total, then the office's yes. */
export function EngineInvoice({ focus, shown, state = "priced" }: { focus: Focus; shown: number; state?: "priced" | "draft" | "pressing" | "approved" }) {
  const done = shown > focus.lines.length;
  return (
    <div className={CARD}>
      <p className={SMALL}>The invoice coldflow.ai prepares</p>
      <ul className="mt-3 flex flex-col gap-2 text-lg">
        {focus.lines.slice(0, shown).map((line) => (
          <li key={line.label} className="flex justify-between gap-4 motion-safe:animate-rise">
            <span>{line.label}</span>
            <span className="tabular-nums">{euros(line.total)}</span>
          </li>
        ))}
      </ul>
      <div className={`mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 transition-opacity duration-300 ${done ? "opacity-100" : "opacity-0"}`}>
        <span className="figure text-4xl text-kept">{euros(focus.engine)}</span>
        {state === "approved" ? (
          <Tag tone="kept" icon="check">Approved by the office</Tag>
        ) : state === "priced" ? (
          <Tag tone="wait" icon="user">To approve</Tag>
        ) : (
          <span className={`inline-flex min-h-11 items-center gap-2 rounded-full bg-ink px-5 font-medium text-on-ink transition-transform duration-200 ${state === "pressing" ? "scale-90" : ""}`}>
            <Icon name="check" size={18} />
            Approve
          </span>
        )}
      </div>
    </div>
  );
}

/** Marion's Monday: the day's leak in Lyon, turning billed, then what it adds up to in a year. */
export function MondayCard({ facts, turned, step }: { facts: FilmFacts; turned: number; step: number }) {
  const { lyon, year } = facts;
  const all = lyon.lostVisits - 1;
  const done = turned >= all;
  return (
    <div className={CARD}>
      <div className="flex items-center gap-3">
        <IconBadge name="chat" tone="live" size="sm" />
        <p className={SMALL}>To Marion · Lyon, {longDate(facts.day27)}</p>
      </div>
      <p className={`figure mt-3 text-6xl ${done ? "text-kept" : "text-lost"}`}>{whole(lyon.lost)}</p>
      <p className={`text-base font-medium ${done ? "text-kept" : "text-lost"}`}>{done ? "billed, from the same reports" : "of finished work never billed"}</p>
      <Level value={(turned + 1) / (all + 1)} className="mt-3 h-3 rounded-full" />
      <p className={`mt-3 border-t border-line pt-3 text-base transition-opacity duration-500 ${step >= 2 ? "opacity-100" : "opacity-0"}`}>
        Over a year: <span className="font-semibold text-lost">{whole(year.lost)}</span> never billed.
      </p>
    </div>
  );
}
