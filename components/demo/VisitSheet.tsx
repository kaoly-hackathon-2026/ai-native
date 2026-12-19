import { Icon } from "@/components/ui/Icon";
import { Tag } from "@/components/ui/Tag";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";

/** One visit, tapped on the scene: who, what was done, what Brévane billed and what our engine bills. */
export function VisitSheet({ visit, onClose }: { visit: ReplayVisit; onClose: () => void }) {
  const lost = visit.lost > 0;
  return (
    <section aria-label={`Visit to ${visit.customer}`} data-sound-on-show="open" className="glass fixed inset-x-3 bottom-3 z-40 max-h-[80svh] overflow-y-auto rounded-card p-5 motion-safe:animate-pop sm:inset-x-auto sm:top-20 sm:right-6 sm:bottom-auto sm:w-96">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl font-medium tracking-tight">{visit.customer}</h2>
          <p className="text-base text-muted">{visit.city}</p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="press -mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-page hover:text-ink">
          <Icon name="close" size={20} />
        </button>
      </div>
      <p className="mt-3 text-lg">{visit.work}</p>
      {visit.machine && <p className="text-base text-muted">{visit.machine}</p>}
      <dl className="mt-4 grid grid-cols-2 gap-x-4 border-t border-line pt-4">
        <div>
          <dt className="text-sm text-muted">Brévane billed</dt>
          <dd className={`figure text-3xl ${lost ? "text-lost" : ""}`}>{visit.invoiced === null ? euros(0) : euros(visit.invoiced)}</dd>
        </div>
        <div>
          <dt className="text-sm text-muted">Our engine bills</dt>
          <dd className="figure text-3xl">{euros(visit.engine)}</dd>
        </div>
      </dl>
      <div className="mt-3">{lost ? <Tag tone="lost" icon="receipt">{euros(visit.lost)} never billed</Tag> : <Tag tone="kept" icon="check">Billed</Tag>}</div>
    </section>
  );
}
