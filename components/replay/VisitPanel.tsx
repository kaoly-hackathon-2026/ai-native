import { euros } from "@/lib/format";
import type { ReplayVisit } from "@/lib/replay/day";
import { clockText } from "@/lib/replay/timeline";

const day = (date: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", timeZone: "UTC" }).format(new Date(date));

/** One visit: what was done, what was billed, and what our engine bills from the same report. */
export function VisitPanel({ visit, onClose }: { visit: ReplayVisit; onClose: () => void }) {
  const nothing = visit.invoiced === null && visit.engine === 0;
  return (
    <section aria-label="Selected visit" className="fixed inset-x-3 bottom-3 z-10 max-h-[calc(100%-1rem)] overflow-y-auto rounded-card bg-page p-4 shadow-lg shadow-ink/10 sm:absolute sm:inset-x-auto sm:right-3 sm:bottom-3 sm:w-88 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h3 className="text-lg font-medium tracking-tight">{visit.customer}</h3>
          <p className="text-sm text-muted">
            {visit.city}, {visit.timeRecorded ? clockText(visit.start) : "time not on the slip"}
          </p>
        </div>
        <button type="button" onClick={onClose} className="-mt-2 -mr-2 min-h-11 rounded-card px-3 text-muted hover:text-ink">Close</button>
      </div>
      <p className="mt-3">{visit.work}</p>
      <p className="text-sm text-muted">{visit.machine ?? "The report does not say which machine"}</p>
      <p lang="fr" className="mt-3 text-sm text-muted">« {visit.frenchReport} »</p>
      {nothing ? (
        <p className="mt-4 border-t border-line pt-3">Nothing to bill for this visit.</p>
      ) : (
        <dl className="mt-4 grid grid-cols-2 gap-x-4 border-t border-line pt-3">
          <div className="flex flex-col">
            <dt className="text-sm text-muted">What happened</dt>
            <dd className={`text-xl font-medium tracking-tight ${visit.lost > 0 ? "text-alert" : ""}`}>{visit.invoiced === null ? "Never billed" : euros(visit.invoiced)}</dd>
            {visit.invoicedOn && <dd className="text-sm text-muted">on {day(visit.invoicedOn)}</dd>}
          </div>
          <div className="flex flex-col">
            <dt className="text-sm text-muted">With coldflow.ai</dt>
            <dd className="text-xl font-medium tracking-tight">{euros(visit.engine)}</dd>
            {visit.toCheck && <dd className="text-sm text-muted">to confirm first</dd>}
          </div>
        </dl>
      )}
    </section>
  );
}
