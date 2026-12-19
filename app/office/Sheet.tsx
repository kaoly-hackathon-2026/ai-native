"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { SignatureImage } from "@/components/ui/SignatureImage";
import { Tag } from "@/components/ui/Tag";
import { dayText } from "@/lib/followups/messages";
import type { Review } from "@/lib/followups/live";
import { euro, lineOf, plural, tagsOf, type Item } from "./items";
import { RESULT } from "./PileRow";

export type Decide = (action: Review["action"], text?: string) => Promise<void>;

const clock = (at: string) => new Intl.DateTimeFormat("en-GB", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Paris" }).format(new Date(at));

/**
 * The draft itself, as a sheet of paper: who it goes to, the subject, the text as it would be sent, the amount.
 * The decision sits at the bottom, always visible.
 */
export function Sheet({ item, result, number, onDecide, onBack }: { item: Item; result: Review["action"] | null; number: string | null; onDecide: Decide; onBack: () => void }) {
  const [editing, setEditing] = useState(false);
  const [text, setText] = useState(item.type === "draft" ? item.draft.french : "");
  const [busy, setBusy] = useState(false);
  const [failed, setFailed] = useState(false);
  const line = lineOf(item);

  const decide = async (action: Review["action"], edited?: string) => {
    setBusy(true);
    setFailed(false);
    try {
      await onDecide(action, edited);
      setEditing(false);
    } catch {
      setFailed(true);
    } finally {
      setBusy(false);
    }
  };

  const actions = (() => {
    if (result) return <Outcome result={result} item={item} number={number} />;
    if (item.type === "dispute" || item.type === "chain")
      return <p className="text-muted">Nothing to approve: a person answers this customer. No reminder goes out on these invoices.</p>;
    if (item.type === "invoice")
      return (
        <>
          <Button disabled={busy} onClick={() => decide("approved")} className="max-sm:flex-1">
            <Icon name="check" size={22} />
            Approve the invoice
          </Button>
          <Button look="secondary" disabled={busy} onClick={() => decide("dismissed")}>
            Dismiss
          </Button>
        </>
      );
    if (editing)
      return (
        <>
          <Button disabled={busy || text.trim() === ""} onClick={() => decide("edited", text.trim())} className="max-sm:flex-1">
            <Icon name="check" size={22} />
            Save and approve
          </Button>
          <Button look="secondary" disabled={busy} onClick={() => (setEditing(false), setText(item.type === "draft" ? item.draft.french : ""))}>
            Cancel
          </Button>
        </>
      );
    return (
      <>
        <Button disabled={busy} onClick={() => decide("approved")} className="max-sm:flex-1">
          <Icon name="check" size={22} />
          Approve
        </Button>
        <Button look="secondary" disabled={busy} onClick={() => setEditing(true)}>
          Edit
        </Button>
        <Button look="secondary" disabled={busy} onClick={() => decide("dismissed")}>
          Dismiss
        </Button>
      </>
    );
  })();

  return (
    <article aria-label={`${line.what}, ${line.name}`} className="@container flex h-full min-h-0 flex-col overflow-hidden bg-page min-[1000px]:card">
      <div className="flex items-center gap-2 border-b border-line px-3 py-2 min-[1000px]:hidden">
        <Button look="quiet" onClick={onBack} className="text-ink">
          <Icon name="back" size={20} />
          All drafts
        </Button>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto overscroll-contain">
        <div key={item.id} className="flex animate-fade flex-col gap-7 px-6 py-7 sm:px-10 sm:py-9">
          <div className="flex flex-col gap-3">
            <p className="flex flex-wrap gap-2">
              {tagsOf(item).map((tag) => (
                <Tag key={tag.text} tone={tag.tone} icon={tag.icon}>
                  {tag.text}
                </Tag>
              ))}
            </p>
            <Why item={item} />
          </div>

          <div className="grid grid-cols-[minmax(0,1fr)] items-end gap-x-8 gap-y-4 border-b border-line pb-6 @2xl:grid-cols-[minmax(0,1fr)_auto]">
            <dl className="grid grid-cols-[auto_minmax(0,1fr)] gap-x-5 gap-y-1.5">
              <dt className="text-muted">To</dt>
              <dd className="font-medium">{line.name}</dd>
              <dt className="text-muted">Subject</dt>
              <dd>{line.what}</dd>
            </dl>
            <p className="flex flex-col @2xl:items-end">
              <span className="figure text-5xl font-light! sm:text-6xl">{line.amount}</span>
              <span className="text-muted">{line.unit}</span>
            </p>
          </div>

          <Body item={item} editing={editing} text={text} setText={setText} />
        </div>
      </div>

      {/* On a phone the sheet covers the pile, where the office's other messages are. */}
      {failed && (
        <div className="px-5 pb-3 min-[1000px]:hidden">
          <Notice>This decision was not saved. Check the connection and try again.</Notice>
        </div>
      )}
      <div className="flex flex-wrap items-center gap-2 border-t border-line bg-page px-5 pt-4 pb-[max(1rem,env(safe-area-inset-bottom))] sm:px-8">{actions}</div>
    </article>
  );
}

/** One sentence: why this draft exists, in the words the draft already carries. */
function Why({ item }: { item: Item }) {
  switch (item.type) {
    case "invoice":
      return (
        <p className="text-lg">
          Reported by {item.stop.technician} on {dayText(item.stop.date)}, job {item.reported.stopId}. Calculated from the 2026 rate card and contract terms.
        </p>
      );
    case "draft":
      return <p className="text-lg">{item.draft.why}</p>;
    case "dispute":
      return <p className="text-lg">They wrote to the accounts mailbox on {dayText(item.dispute.invoice.dispute?.on ?? item.dispute.invoice.issuedOn)}.</p>;
    case "chain":
      return <p className="text-lg">Chains pay at their own pace and leave if pushed.</p>;
  }
}

function Body({ item, editing, text, setText }: { item: Item; editing: boolean; text: string; setText: (text: string) => void }) {
  switch (item.type) {
    case "draft":
      return editing ? (
        <label className="flex flex-col gap-2">
          <span className="text-muted">Message in French</span>
          <textarea
            value={text}
            onChange={(e) => setText(e.target.value)}
            rows={12}
            autoFocus
            className="rounded-block border border-muted bg-page p-5 text-base leading-relaxed"
          />
        </label>
      ) : (
        <>
          <div lang="fr" className="text-lg leading-relaxed whitespace-pre-line">
            {item.draft.french}
          </div>
          <details className="group">
            <summary className="press inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full pr-4 text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
              <Icon name="arrow" size={18} className="transition-transform duration-200 group-open:rotate-90" />
              Read it in English
            </summary>
            <p className="mt-2 border-l-2 border-line pl-5 leading-relaxed whitespace-pre-line text-muted">{item.draft.english}</p>
          </details>
        </>
      );
    case "invoice":
      return <InvoiceBody item={item} />;
    case "dispute": {
      const { invoice, heldInvoices } = item.dispute;
      return (
        <>
          <Held>
            Never chased automatically. Answer them first: no reminder goes out on any of their invoices
            {heldInvoices > 1 ? `. ${heldInvoices - 1} other overdue ${heldInvoices === 2 ? "invoice is" : "invoices are"} on hold too.` : "."}
          </Held>
          <blockquote className="flex flex-col gap-2 border-l-2 border-line pl-5">
            <q lang="fr" className="text-lg leading-relaxed">
              {invoice.dispute?.french}
            </q>
            {invoice.dispute?.english && <span className="text-muted">“{invoice.dispute.english}”</span>}
          </blockquote>
        </>
      );
    }
    case "chain":
      return (
        <Held>
          Never chased automatically. Call their accounts department, one chain at a time: {plural(item.chain.invoices, "invoice")}, {euro(item.chain.inclVat)} incl. VAT.
        </Held>
      );
  }
}

function Held({ children }: { children: ReactNode }) {
  return (
    <p className="flex items-start gap-3 rounded-block bg-wait-soft p-5 text-ink">
      <Icon name="hourglass" size={22} className="mt-0.5 text-wait" />
      <span>{children}</span>
    </p>
  );
}

function InvoiceBody({ item }: { item: Extract<Item, { type: "invoice" }> }) {
  const { invoice, signature, at } = item.reported;
  return (
    <>
      <table className="w-full text-left">
        <tbody>
          {invoice.lines.map((line, i) => (
            <tr key={i} className="border-b border-line align-baseline">
              <th scope="row" className="py-2.5 pr-4 font-normal">
                {line.label}
                {line.quantity !== 1 && !line.label.startsWith("Labour") && <span className="text-muted"> × {line.quantity}</span>}
              </th>
              <td className="py-2.5 text-right whitespace-nowrap tabular-nums">{euro(line.total)}</td>
            </tr>
          ))}
          {invoice.covered.map((line, i) => (
            <tr key={`covered-${i}`} className="border-b border-line align-baseline text-muted">
              <th scope="row" className="py-2.5 pr-4 font-normal">
                {line.label}, covered by the contract
              </th>
              <td className="py-2.5 text-right whitespace-nowrap tabular-nums">{euro(0)}</td>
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
            <td className="text-right whitespace-nowrap tabular-nums">{euro(invoice.totalInclVat)}</td>
          </tr>
        </tbody>
      </table>
      {invoice.toCheck.length > 0 && (
        <div className="flex items-start gap-3 rounded-block bg-wait-soft p-5">
          <Icon name="alert" size={22} className="mt-0.5 text-wait" />
          <ul className="flex flex-col gap-1">
            {invoice.toCheck.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </div>
      )}
      {signature ? (
        <div className="flex flex-wrap items-end gap-5">
          <SignatureImage path={signature} label="Customer's signature" className="max-w-48 rounded-block border border-line" />
          <p className="text-kept">Signed by the customer at {clock(at)}</p>
        </div>
      ) : (
        <p className="text-muted">Not signed by the customer.</p>
      )}
    </>
  );
}

/** What was decided, in place of the buttons. */
function Outcome({ result, item, number }: { result: Review["action"]; item: Item; number: string | null }) {
  const look = RESULT[result];
  return (
    <p className="flex flex-wrap items-center gap-3">
      <Tag tone={look.tone} icon={look.tone === "kept" ? "check" : "close"}>
        {look.text}
      </Tag>
      <span className="text-muted">
        {item.type === "invoice"
          ? number
            ? `Invoice number ${number}, in the accounting file at the end of the pile.`
            : "It will not be billed."
          : "Nothing is sent: it stays here."}
      </span>
    </p>
  );
}
