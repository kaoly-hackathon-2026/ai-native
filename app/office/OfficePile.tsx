"use client";

import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Block, Card } from "@/components/ui/Card";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Level } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { connectorFor, nextNumber, rowOf } from "@/lib/accounting";
import { TODAY } from "@/lib/clock";
import type { StopInfo } from "@/lib/followups/facts";
import { approvalOrder, invoiceDraftId, isApproval, reportedOf, reviewsOf, type Reported, type Review } from "@/lib/followups/live";
import { dayText, money } from "@/lib/followups/messages";
import type { Draft, DraftKind, FollowUpTotals, SetAside } from "@/lib/followups/types";
import type { Branch } from "@/lib/types";
import { play } from "@/lib/sound";
import { SignatureImage } from "@/components/ui/SignatureImage";
import { useLiveEvents } from "@/lib/use-live-events";

type Filter = "all" | "reminder" | "credit_note" | "quote" | "contract";
type Counts = Record<DraftKind | "all", number>;
type Send = (draftId: string, action: Review["action"], text?: string) => Promise<void>;

const PAGE = 8;
const euro = (amount: number) => money(amount, "en");
const plural = (n: number, word: string) => `${n.toLocaleString("en-GB")} ${word}${n === 1 ? "" : "s"}`;
/** "€1,204.50 incl. VAT" shown as a large amount and its quiet unit. */
const stakeParts = (label: string) => {
  const cut = label.indexOf(" ");
  return cut > 0 ? { amount: label.slice(0, cut), unit: label.slice(cut + 1) } : { amount: label, unit: "" };
};
const matches = (filter: Filter, kind: DraftKind) => filter === "all" || filter === kind || (filter === "contract" && (kind === "renewal" || kind === "win_back"));

function download(name: string, content: string) {
  const url = URL.createObjectURL(new Blob([content], { type: "text/csv;charset=utf-8" }));
  const link = Object.assign(document.createElement("a"), { href: url, download: name });
  link.click();
  URL.revokeObjectURL(url);
}

export function OfficePile({
  drafts,
  counts,
  setAside,
  totals,
  stops,
  lastInvoiceNumber,
}: {
  drafts: Draft[];
  counts: Counts;
  setAside: SetAside;
  totals: FollowUpTotals;
  stops: Record<string, StopInfo>;
  lastInvoiceNumber: Record<Branch, string>;
}) {
  const { events, error, send } = useLiveEvents("Office");
  const [filter, setFilter] = useState<Filter>("all");
  const [shown, setShown] = useState(PAGE);
  const [problem, setProblem] = useState<string | null>(null);
  /** The draft pulled out of the pile by hand. Otherwise the one with the most at stake is on top. */
  const [picked, setPicked] = useState<string | null>(null);

  const reviews = useMemo(() => reviewsOf(events), [events]);
  const reported = useMemo(
    () =>
      reportedOf(events).flatMap((r) => {
        const stop = stops[r.stopId];
        return stop ? [{ ...r, stop }] : [];
      }),
    [events, stops],
  );
  const order = useMemo(() => approvalOrder(events, (stopId) => stops[stopId]?.branch ?? null), [events, stops]);
  const open = drafts.filter((d) => !reviews.has(d.id) && matches(filter, d.kind));
  const done = drafts.filter((d) => reviews.has(d.id));
  const invoicesToApprove = reported.filter((r) => !reviews.has(invoiceDraftId(r.stopId)));
  const invoicesDone = reported.filter((r) => reviews.has(invoiceDraftId(r.stopId)));

  const review: Send = async (draftId, action, text) => {
    setProblem(null);
    try {
      await send({ kind: "draft_reviewed", draftId, action, text: text ?? null });
      if (action !== "dismissed") play("success");
    } catch {
      setProblem("This change was not saved. Check the connection and try again.");
      throw new Error("not saved");
    }
  };

  const filters = [
    { value: "all" as const, text: "All" },
    { value: "reminder" as const, text: "Reminders" },
    { value: "credit_note" as const, text: "Credit notes" },
    { value: "quote" as const, text: "Quotes" },
    { value: "contract" as const, text: "Contracts" },
  ];

  const top = open.find((d) => d.id === picked) ?? open[0] ?? null;
  const next = open.filter((d) => d !== top);
  const waiting = drafts.filter((d) => !reviews.has(d.id)).length + invoicesToApprove.length;
  const handled = done.length + invoicesDone.length;

  return (
    <>
      <PageHeader>
        <ButtonLink look="quiet" href="/monday">
          Marion&apos;s message
        </ButtonLink>
      </PageHeader>
      <main className="mx-auto flex max-w-3xl flex-col gap-14 px-5 pt-4 pb-24 sm:px-8 sm:pt-8">
        <div className="stagger flex flex-col gap-6">
          <div className="flex flex-col gap-3">
            <h1 className="text-5xl leading-[1.02] font-medium tracking-tight sm:text-6xl">Drafts to approve</h1>
            <p className="max-w-2xl text-lg text-muted">
              Every invoice, reminder and renewal is written for you, most money first. Approve, edit or dismiss. Nothing is sent: Brévane&apos;s customers are fictional, so approved
              drafts stay here.
            </p>
          </div>
          <Card className="flex flex-col gap-5">
            <div className="flex items-end justify-between gap-6">
              <p className="flex flex-col gap-1">
                <span className="figure text-6xl sm:text-7xl">{waiting}</span>
                <span className="text-muted">waiting for you</span>
              </p>
              <p className="flex flex-col items-end gap-1 text-right">
                <span className="figure text-3xl sm:text-4xl">{handled}</span>
                <span className="text-muted">handled today</span>
              </p>
            </div>
            <Level value={waiting + handled > 0 ? handled / (waiting + handled) : 0} />
          </Card>
        </div>

        {(error || problem) && <Notice>{problem ?? `Live updates paused: ${error}. They resume by themselves.`}</Notice>}

        {invoicesToApprove.length > 0 && (
          <section aria-labelledby="invoices" className="flex flex-col gap-5">
            <h2 id="invoices" className="text-2xl font-medium tracking-tight">
              Reported today, ready to bill
            </h2>
            {invoicesToApprove.map((r, i) => (
              <InvoiceCard key={r.stopId} reported={r} stop={r.stop} onReview={review} main={i === 0} />
            ))}
          </section>
        )}

        <section aria-labelledby="pile" className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-4">
            <div>
              <h2 id="pile" className="text-2xl font-medium tracking-tight">
                Follow-ups
              </h2>
              <p className="text-muted">
                {plural(counts.reminder, "reminder")}, {plural(counts.credit_note, "credit note")}, {plural(counts.quote, "quote")}, {plural(counts.renewal + counts.win_back, "contract")}. The {drafts.length} with the most at
                stake are here.
              </p>
            </div>
            <Choice
              label="Show"
              options={filters}
              value={filter}
              onChange={(value) => {
                setFilter(value);
                setShown(PAGE);
                setPicked(null);
              }}
            />
          </div>
          {open.length === 0 && (
            <div className="flex flex-col items-center gap-4 rounded-card bg-surface px-6 py-14 text-center">
              <span className="grid size-14 place-items-center rounded-full bg-glow-high text-ink">
                <Icon name="check" size={28} />
              </span>
              <p className="text-xl">Nothing left here. Well done.</p>
            </div>
          )}
          {top && (
            <div id="top-draft" className="relative scroll-mt-6">
              {/* The rest of the pile, peeking out behind the draft on top. */}
              {next.length > 0 && <div aria-hidden className="card absolute inset-x-4 -bottom-3 h-12 opacity-70 sm:inset-x-6" />}
              {next.length > 1 && <div aria-hidden className="card absolute inset-x-8 -bottom-6 h-12 opacity-40 sm:inset-x-12" />}
              <DraftCard key={top.id} draft={top} onReview={review} main={invoicesToApprove.length === 0} />
            </div>
          )}
          {next.length > 0 && (
            <div className="mt-6 flex flex-col gap-2">
              <h3 className="text-muted">Then, {plural(next.length, "more draft")}</h3>
              <ul className="flex flex-col">
                {next.slice(0, shown - 1).map((draft) => (
                  <li key={draft.id} className="border-b border-line last:border-b-0">
                    <button
                      type="button"
                      onClick={() => {
                        setPicked(draft.id);
                        document.getElementById("top-draft")?.scrollIntoView({ block: "start", behavior: "smooth" });
                      }}
                      className="press group -mx-3 flex w-[calc(100%+1.5rem)] flex-wrap items-baseline justify-between gap-x-6 gap-y-1 rounded-block px-3 py-4 text-left hover:bg-page hover:shadow-card"
                    >
                      <span className="min-w-0 flex-1 basis-64">
                        <span className="block font-medium">{draft.title}</span>
                        <span className="block text-muted">
                          {draft.customerName}, {draft.branch}
                        </span>
                      </span>
                      <span className="flex items-center gap-2 tracking-tight tabular-nums">
                        {draft.stakeLabel}
                        <Icon name="arrow" size={18} className="text-muted transition-transform duration-200 group-hover:translate-x-1 group-hover:text-ink" />
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          )}
          {open.length > shown && (
            <Button look="secondary" onClick={() => setShown((n) => n + PAGE)} className="self-center">
              Show {Math.min(PAGE, open.length - shown)} more
            </Button>
          )}
        </section>

        <SetAsideSection setAside={setAside} totals={totals} />

        {(done.length > 0 || invoicesDone.length > 0) && (
          <section aria-labelledby="done" className="flex flex-col gap-5">
            <h2 id="done" className="text-2xl font-medium tracking-tight">
              Done today
            </h2>
            {invoicesDone.map((r) => (
              <ApprovedInvoice
                key={r.stopId}
                reported={r}
                stop={r.stop}
                review={reviews.get(invoiceDraftId(r.stopId))}
                number={order.has(r.stopId) ? nextNumber(lastInvoiceNumber[r.stop.branch], order.get(r.stopId) ?? 0) : null}
              />
            ))}
            <ul className="flex flex-col">
              {done.map((draft) => {
                const action = reviews.get(draft.id)?.action ?? "approved";
                return (
                  <li key={draft.id} className="flex animate-rise flex-wrap items-center justify-between gap-x-4 gap-y-1 border-b border-line py-4 last:border-b-0">
                    <span className="flex items-center gap-3">
                      <span className={`grid size-7 shrink-0 place-items-center rounded-full ${action === "dismissed" ? "bg-surface text-muted" : "bg-glow-high text-ink"}`}>
                        <Icon name={action === "dismissed" ? "close" : "check"} size={16} />
                      </span>
                      <span>
                        {draft.title} <span className="text-muted">· {draft.customerName}</span>
                      </span>
                    </span>
                    <span className="text-muted">{REVIEW_TEXT[action]}</span>
                  </li>
                );
              })}
            </ul>
          </section>
        )}
      </main>
    </>
  );
}

const REVIEW_TEXT: Record<Review["action"], string> = { approved: "Approved", edited: "Approved with your changes", dismissed: "Dismissed" };
const BRANCH_FILE: Record<Branch, string> = { Paris: "Paris, Sage", Lyon: "Lyon, EBP" };

function DraftCard({ draft, onReview, main }: { draft: Draft; onReview: Send; main: boolean }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(draft.french);
  const [busy, setBusy] = useState(false);

  const act = async (action: Review["action"], edited?: string) => {
    setBusy(true);
    try {
      await onReview(draft.id, action, edited);
    } catch {
      setBusy(false);
    }
  };
  const stake = stakeParts(draft.stakeLabel);

  return (
    <Card className="relative flex animate-rise flex-col gap-6 sm:p-8">
      <div className="flex flex-col gap-4">
        <h3 className="text-xl font-medium tracking-tight">{draft.title}</h3>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="figure text-5xl sm:text-7xl">{stake.amount}</span>
          <span className="text-muted">{stake.unit}</span>
        </p>
      </div>
      <div className="grid gap-3 sm:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <Block className="flex flex-col gap-1">
          <span className="text-muted">To</span>
          <span>
            {draft.customerName}, {draft.branch}
          </span>
        </Block>
        <Block className="flex flex-col gap-1">
          <span className="text-muted">Why now</span>
          <span>{draft.why}</span>
        </Block>
      </div>
      {editing ? (
        <label className="flex flex-col gap-2">
          <span className="text-muted">Message in French</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={10}
            className="rounded-block border border-muted bg-page p-5 text-base leading-relaxed"
          />
        </label>
      ) : (
        <div lang="fr" className="rounded-block border border-line p-5 leading-relaxed whitespace-pre-line">
          {draft.french}
        </div>
      )}
      {!editing && (
        <details className="group -mt-2">
          <summary className="press inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full pr-4 text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
            <Icon name="arrow" size={18} className="transition-transform duration-200 group-open:rotate-90" />
            Read it in English
          </summary>
          <p className="mt-2 border-l border-line pl-5 leading-relaxed whitespace-pre-line text-muted">{draft.english}</p>
        </details>
      )}
      <div className="flex flex-wrap items-center gap-2">
        {editing ? (
          <>
            <Button look={main ? "primary" : "secondary"} disabled={busy || text.trim() === ""} onClick={() => act("edited", text.trim())}>
              Save and approve
            </Button>
            <Button look="quiet" disabled={busy} onClick={() => (setEditing(false), setText(draft.french))}>
              Cancel
            </Button>
          </>
        ) : (
          <>
            <Button look={main ? "primary" : "secondary"} disabled={busy} onClick={() => act("approved")} className="max-sm:w-full">
              <Icon name="check" size={22} />
              Approve
            </Button>
            <Button look="secondary" disabled={busy} onClick={() => setEditing(true)} className="max-sm:flex-1">
              Edit
            </Button>
            <Button look="quiet" disabled={busy} onClick={() => act("dismissed")} className="max-sm:flex-1 max-sm:justify-center">
              Dismiss
            </Button>
          </>
        )}
      </div>
    </Card>
  );
}

function InvoiceLines({ reported }: { reported: Reported }) {
  const { invoice } = reported;
  return (
    <table className="w-full text-left">
      <tbody>
        {invoice.lines.map((line, i) => (
          <tr key={i} className="border-b border-line align-baseline">
            <th scope="row" className="py-2 pr-4 font-normal">
              {line.label}
              {line.quantity !== 1 && !line.label.startsWith("Labour") && <span className="text-muted"> × {line.quantity}</span>}
            </th>
            <td className="py-2 text-right whitespace-nowrap">{euro(line.total)}</td>
          </tr>
        ))}
        {invoice.covered.map((line, i) => (
          <tr key={`covered-${i}`} className="border-b border-line align-baseline text-muted">
            <th scope="row" className="py-2 pr-4 font-normal">
              {line.label}, covered by the contract
            </th>
            <td className="py-2 text-right whitespace-nowrap">{euro(0)}</td>
          </tr>
        ))}
        <tr className="align-baseline">
          <th scope="row" className="pt-3 pr-4 font-medium">
            Total excl. VAT
          </th>
          <td className="pt-3 text-right text-xl font-medium tracking-tight whitespace-nowrap tabular-nums">{euro(invoice.totalExclVat)}</td>
        </tr>
        <tr className="align-baseline text-muted">
          <th scope="row" className="pr-4 font-normal">
            Incl. VAT
          </th>
          <td className="text-right whitespace-nowrap">{euro(invoice.totalInclVat)}</td>
        </tr>
      </tbody>
    </table>
  );
}

const clock = (at: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date(at));

/** Replaces the signed paper slip: the customer's signature and when it was given. */
function Signed({ reported }: { reported: Reported }) {
  if (!reported.signature) return <p className="text-muted">Not signed by the customer.</p>;
  return (
    <div className="flex items-center gap-4">
      <SignatureImage path={reported.signature} label="Customer's signature" className="max-w-40 rounded-card border border-line" />
      <p>Signed by the customer at {clock(reported.at)}</p>
    </div>
  );
}

function InvoiceCard({ reported, stop, onReview, main }: { reported: Reported; stop: StopInfo; onReview: Send; main: boolean }) {
  const [busy, setBusy] = useState(false);
  const act = async (action: Review["action"]) => {
    setBusy(true);
    try {
      await onReview(invoiceDraftId(reported.stopId), action);
    } catch {
      setBusy(false);
    }
  };
  return (
    <Card data-sound-on-show="open" className="flex animate-rise flex-col gap-6 sm:p-8">
      <div className="flex flex-col gap-4">
        <h3 className="text-xl font-medium tracking-tight">Invoice for {stop.customerName}</h3>
        <p className="flex flex-wrap items-baseline gap-x-3">
          <span className="figure text-5xl sm:text-7xl">{euro(reported.invoice.totalExclVat)}</span>
          <span className="text-muted">excl. VAT</span>
        </p>
        <p className="text-muted">
          Reported by {stop.technician} on {dayText(stop.date)}, job {reported.stopId}. Calculated from the 2026 rate card and
          contract terms.
        </p>
      </div>
      <Block>
        <InvoiceLines reported={reported} />
      </Block>
      <Signed reported={reported} />
      {reported.invoice.toCheck.length > 0 && (
        <ul className="hatch flex list-disc flex-col gap-1 rounded-block border border-line py-4 pr-5 pl-9">
          {reported.invoice.toCheck.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      )}
      <div className="flex flex-wrap items-center gap-2">
        <Button look={main ? "primary" : "secondary"} disabled={busy} onClick={() => act("approved")} className="max-sm:w-full">
          <Icon name="check" size={22} />
          Approve the invoice
        </Button>
        <Button look="quiet" disabled={busy} onClick={() => act("dismissed")} className="max-sm:w-full max-sm:justify-center">
          Dismiss
        </Button>
      </div>
    </Card>
  );
}

function ApprovedInvoice({ reported, stop, review, number }: { reported: Reported; stop: StopInfo; review: Review | undefined; number: string | null }) {
  const approved = isApproval(review) && number;
  const connector = connectorFor(stop.branch);
  const file = () => {
    if (!number) return;
    const rows = [rowOf({ invoice: reported.invoice, number, customerId: stop.customerId, issuedOn: TODAY })];
    download(connector.fileName(rows), connector.write(rows));
  };
  return (
    <Card className="flex animate-rise flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h3 className="flex items-center gap-3 text-xl font-medium tracking-tight">
          <span className={`grid size-8 shrink-0 place-items-center rounded-full ${approved ? "bg-glow-high text-ink" : "bg-surface text-muted"}`}>
            <Icon name={approved ? "check" : "close"} size={18} />
          </span>
          Invoice for {stop.customerName}
        </h3>
        <span className="font-medium tracking-tight tabular-nums">{euro(reported.invoice.totalExclVat)} excl. VAT</span>
      </div>
      {approved ? (
        <>
          <p className="text-muted">
            Approved as {number}, the next number in {BRANCH_FILE[stop.branch]}. Import the file into {connector.software}: it uses the same columns as its own export.
          </p>
          <div>
            <Button look="secondary" onClick={file}>
              <Icon name="doc" size={22} />
              {connector.label}
            </Button>
          </div>
        </>
      ) : (
        <p className="text-muted">Dismissed: it will not be billed.</p>
      )}
    </Card>
  );
}

function SetAsideSection({ setAside, totals }: { setAside: SetAside; totals: FollowUpTotals }) {
  return (
    <section aria-labelledby="set-aside" className="flex flex-col gap-6">
      <div>
        <h2 id="set-aside" className="text-2xl font-medium tracking-tight">
          For a person, never chased automatically
        </h2>
        <p className="text-muted">
          {euro(totals.overdue.inclVat)} is overdue incl. VAT across {plural(totals.overdue.count, "invoice")}, {euro(totals.neverChased.inclVat)} of it never chased. These stay
          out of the reminders.
        </p>
      </div>

      <Card className="flex flex-col gap-4 overflow-hidden">
        {/* Hatched: held back on purpose, for a person. */}
        <div aria-hidden className="hatch -mx-6 -mt-6 h-8 border-b border-line" />
        <h3 className="text-xl font-medium tracking-tight">
          {plural(setAside.disputes.length, "customer")} disputing an invoice, {euro(totals.disputes.inclVat)}
        </h3>
        <p className="-mt-2 text-muted">They wrote to the accounts mailbox. Answer them first: no reminder goes out on any of their invoices.</p>
        <ul className="flex flex-col">
          {setAside.disputes.slice(0, 5).map(({ invoice, customerName, heldInvoices }) => (
            <li key={invoice.number} className="flex flex-col gap-1 border-t border-line py-4">
              <span className="flex flex-wrap items-baseline justify-between gap-x-4">
                <span className="font-medium">{customerName}</span>
                <span>
                  {invoice.number}, {euro(invoice.inclVat)}
                </span>
              </span>
              <q lang="fr" className="italic">
                {invoice.dispute?.french}
              </q>
              {invoice.dispute?.english && <span className="text-muted">“{invoice.dispute.english}”</span>}
              <span className="text-muted">
                Written on {dayText(invoice.dispute?.on ?? invoice.issuedOn)}
                {heldInvoices > 1 ? `. ${heldInvoices - 1} other overdue ${heldInvoices === 2 ? "invoice is" : "invoices are"} on hold too.` : "."}
              </span>
            </li>
          ))}
        </ul>
        {setAside.disputes.length > 5 && <p className="text-muted">And {setAside.disputes.length - 5} more.</p>}
      </Card>

      <Card className="flex flex-col gap-4 overflow-hidden">
        <div aria-hidden className="hatch -mx-6 -mt-6 h-8 border-b border-line" />
        <h3 className="text-xl font-medium tracking-tight">
          {plural(totals.chains.count, "invoice")} from {plural(setAside.chains.length, "chain")}, {euro(totals.chains.inclVat)}
        </h3>
        <p className="-mt-2 text-muted">Chains pay at their own pace and leave if pushed. Call their accounts department, one chain at a time.</p>
        <ul className="flex flex-col">
          {setAside.chains.slice(0, 5).map((chain) => (
            <li key={chain.name} className="flex flex-wrap items-baseline justify-between gap-x-4 border-t border-line py-3">
              <span>{chain.name}</span>
              <span className="text-muted">
                {plural(chain.invoices, "invoice")}, {euro(chain.inclVat)}
              </span>
            </li>
          ))}
        </ul>
      </Card>
    </section>
  );
}
