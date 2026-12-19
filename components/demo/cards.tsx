import { Tag } from "@/components/ui/Tag";
import { euros } from "@/lib/format";
import type { FilmFacts } from "@/lib/replay/story";

type Focus = FilmFacts["focus"];

/** A card standing in the scene's world: white, a soft shadow, slightly tilted, rising as it appears. */
const CARD = "w-[min(22rem,calc(100vw-2rem))] rounded-card bg-page p-5 shadow-float motion-safe:animate-rise";

/** The technician's paper slip, as written, and what it means. */
export function Slip({ focus, tilt = true }: { focus: Focus; tilt?: boolean }) {
  return (
    <div className={`${CARD} bg-[#fbf8f1] ${tilt ? "-rotate-2" : ""}`}>
      <p className="text-sm font-medium text-muted">Paper slip · {focus.van}</p>
      <p lang="fr" className="mt-2 font-serif text-lg leading-snug text-ink italic">« {focus.frenchReport} »</p>
      <p className="mt-3 border-t border-line pt-3 text-base text-muted">{focus.meaning}</p>
    </div>
  );
}

/** The invoice Brévane sent: the labour, and an empty line where the part should be. */
export function SentInvoice({ focus, tilt = true }: { focus: Focus; tilt?: boolean }) {
  return (
    <div className={`${CARD} ${tilt ? "rotate-1" : ""}`}>
      <p className="text-sm font-medium text-muted">The invoice Brévane sent</p>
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
        <span className="figure text-2xl">{euros(focus.invoiced)}</span>
        {focus.lateDays !== null && focus.lateDays > 1 && <Tag tone="lost" icon="receipt">Billed {focus.lateDays} days later</Tag>}
      </p>
    </div>
  );
}

/** The technician speaks; the words appear. */
export function Phone({ focus, share, tilt = true }: { focus: Focus; share: number; tilt?: boolean }) {
  const words = focus.frenchReport.split(" ");
  const said = words.slice(0, Math.max(1, Math.ceil(words.length * Math.min(share * 1.25, 1)))).join(" ");
  return (
    <div className={`${CARD} w-[min(18rem,calc(100vw-2rem))] ${tilt ? "-rotate-1" : ""}`}>
      <p className="text-sm font-medium text-muted">The technician speaks · {focus.van}</p>
      <div aria-hidden className="mt-3 flex h-10 items-center gap-1">
        {Array.from({ length: 22 }, (_, i) => (
          <span key={i} className="w-1.5 rounded-full bg-live motion-safe:animate-breathe" style={{ height: `${30 + ((i * 37) % 60)}%`, animationDelay: `${(i % 7) * 90}ms` }} />
        ))}
      </div>
      <p lang="fr" className="mt-3 min-h-20 text-lg leading-snug">« {said} »</p>
    </div>
  );
}

/** Our engine's invoice from the same report, line by line, then its total. */
export function EngineInvoice({ focus, shown, tilt = true }: { focus: Focus; shown: number; tilt?: boolean }) {
  const done = shown > focus.lines.length;
  return (
    <div className={`${CARD} ${tilt ? "rotate-1" : ""}`}>
      <p className="text-sm font-medium text-muted">The invoice coldflow.ai prepares</p>
      <ul className="mt-3 flex flex-col gap-2 text-lg">
        {focus.lines.slice(0, shown).map((line) => (
          <li key={line.label} className="flex justify-between gap-4 motion-safe:animate-rise">
            <span>{line.label}</span>
            <span className="tabular-nums">{euros(line.total)}</span>
          </li>
        ))}
      </ul>
      <div className={`mt-3 flex flex-wrap items-center justify-between gap-3 border-t border-line pt-3 transition-opacity duration-300 ${done ? "opacity-100" : "opacity-0"}`}>
        <span className="figure text-2xl text-kept">{euros(focus.engine)}</span>
        <Tag tone="wait" icon="user">Waiting for the office’s approval</Tag>
      </div>
    </div>
  );
}
