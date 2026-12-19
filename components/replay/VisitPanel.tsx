import { Icon } from "@/components/ui/Icon";
import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";
import { clockText } from "@/lib/replay/timeline";

const day = (date: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date));

/** One visit: what was done, what was billed, and what our engine bills from the same report. */
export function VisitPanel({ visit, onClose }: { visit: ReplayVisit; onClose: () => void }) {
  const nothing = visit.invoiced === null && visit.engine === 0;
  return (
    <section aria-label="Selected visit" data-sound-on-show="open" className="glass fixed inset-x-3 bottom-3 z-30 max-h-[calc(100svh-1.5rem)] animate-pop overflow-y-auto rounded-card p-5 sm:absolute sm:inset-x-auto sm:top-16 sm:bottom-auto sm:left-[calc(50%-12rem)] sm:max-h-[calc(100%-5rem)] sm:w-96">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-xl font-medium tracking-tight">{visit.customer}</h3>
          <p className="text-sm text-muted">
            {visit.city}, {visit.timeRecorded ? clockText(visit.start) : "time not on the slip"}
          </p>
        </div>
        <button type="button" onClick={onClose} aria-label="Close" className="press -mt-1 -mr-1 grid size-11 shrink-0 place-items-center rounded-full text-muted hover:bg-page hover:text-ink">
          <Icon name="close" size={20} />
        </button>
      </div>
      <p className="mt-3 text-lg">{visit.work}</p>
      <p className="text-sm text-muted">{visit.machine ?? "The report does not say which machine"}</p>
      <p lang="fr" className="mt-3 rounded-block bg-page/70 px-4 py-3 text-sm text-muted">« {visit.frenchReport} »</p>
      {nothing ? (
        <p className="mt-4 border-t border-line pt-3">Nothing to bill for this visit.</p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 border-t border-line pt-4">
          <div className="flex flex-col">
            <dt className="text-sm text-muted">Today</dt>
            <dd className={`figure text-3xl ${visit.lost > 0 ? "text-alert" : ""}`}>{visit.invoiced === null ? "Never billed" : euros(visit.invoiced)}</dd>
            {visit.invoicedOn && <dd className="mt-1 text-sm text-muted">billed on {day(visit.invoicedOn)}</dd>}
          </div>
          <div className="flex flex-col">
            <dt className="text-sm text-muted">With coldflow.ai</dt>
            <dd className="figure text-3xl">{euros(visit.engine)}</dd>
            {visit.toCheck && <dd className="mt-1 text-sm text-muted">to confirm first</dd>}
          </div>
        </dl>
      )}
    </section>
  );
}
