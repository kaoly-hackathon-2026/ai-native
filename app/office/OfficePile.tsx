"use client";

import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { Icon } from "@/components/ui/Icon";
import { Level } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { nextNumber } from "@/lib/accounting";
import type { StopInfo } from "@/lib/followups/facts";
import { approvalOrder, invoiceDraftId, isApproval, reportedOf, reviewsOf, type Review } from "@/lib/followups/live";
import type { Draft, SetAside } from "@/lib/followups/types";
import { play } from "@/lib/sound";
import type { Branch } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";
import { AccountingFiles, type Approved } from "./AccountingFiles";
import { itemsOf, plural, shownIn, type Filter, type Item } from "./items";
import { PileRow } from "./PileRow";
import { Sheet } from "./Sheet";

const FILTERS = [
  { value: "all" as const, text: "All" },
  { value: "reminder" as const, text: "Reminders" },
  { value: "credit_note" as const, text: "Credit notes" },
  { value: "quote" as const, text: "Quotes" },
  { value: "contract" as const, text: "Contracts" },
];

/** The office: a person reads one draft, decides, and the next one comes. Nothing is sent. */
export function OfficePile({ drafts, setAside, stops, lastInvoiceNumber }: { drafts: Draft[]; setAside: SetAside; stops: Record<string, StopInfo>; lastInvoiceNumber: Record<Branch, string> }) {
  const { events, error, send } = useLiveEvents("Office");
  const [filter, setFilter] = useState<Filter>("all");
  const [picked, setPicked] = useState<string | null>(null);
  /** On a phone the sheet opens over the pile. */
  const [opened, setOpened] = useState(false);
  const [problem, setProblem] = useState<{ message: string; retry: () => void } | null>(null);

  const reviews = useMemo(() => reviewsOf(events), [events]);
  const invoices = useMemo(() => reportedOf(events).flatMap((r) => {
        const stop = stops[r.stopId];
        return stop ? [{ ...r, stop }] : [];
      }), [events, stops]);
  const order = useMemo(() => approvalOrder(events, (stopId) => stops[stopId]?.branch ?? null), [events, stops]);
  const items = useMemo(() => itemsOf(invoices, drafts, setAside), [invoices, drafts, setAside]);
  const shown = items.filter((item) => shownIn(filter, item));
  const resultOf = (item: Item) => reviews.get(item.id)?.action ?? null;
  const decidable = (item: Item) => item.type === "invoice" || item.type === "draft";
  const isOpen = (item: Item) => decidable(item) && !resultOf(item);

  const selected = shown.find((item) => item.id === picked) ?? shown.find(isOpen) ?? null;
  const toDecide = items.filter(isOpen).length;
  const handled = items.filter((item) => decidable(item) && resultOf(item)).length;
  const numberOf = (item: Item) => (item.type === "invoice" && order.has(item.reported.stopId) ? nextNumber(lastInvoiceNumber[item.stop.branch], order.get(item.reported.stopId) ?? 0) : null);
  const approved: Approved[] = invoices.flatMap((r) => {
    const number = order.has(r.stopId) ? nextNumber(lastInvoiceNumber[r.stop.branch], order.get(r.stopId) ?? 0) : null;
    return number && isApproval(reviews.get(invoiceDraftId(r.stopId))) ? [{ reported: r, stop: r.stop, number }] : [];
  });

  const pick = (id: string) => {
    setPicked(id);
    setOpened(true);
  };

  /** Saved first, then the sound and the next draft: nothing looks approved before it is. */
  const decide = (item: Item) => async (action: Review["action"], text?: string) => {
    setProblem(null);
    try {
      await send({ kind: "draft_reviewed", draftId: item.id, action, text: text ?? null });
    } catch {
      setProblem({ message: "This decision was not saved. Check the connection and try again.", retry: () => void decide(item)(action, text) });
      throw new Error("not saved");
    }
    if (action !== "dismissed") play("success");
    const at = shown.indexOf(item);
    const next = [...shown.slice(at + 1), ...shown.slice(0, at)].find((other) => other !== item && isOpen(other));
    setPicked(next?.id ?? null);
    if (next) document.getElementById(`row-${next.id}`)?.scrollIntoView({ block: "nearest", behavior: "smooth" });
  };

  return (
    <div className="relative isolate flex min-h-dvh flex-col min-[1000px]:h-dvh min-[1000px]:overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-[#e7f0f5] to-[#eef3f6]" />
      <PageHeader>
        <ButtonLink look="quiet" href="/monday" className="text-ink">
          Marion&apos;s message
          <Icon name="arrow" size={18} />
        </ButtonLink>
      </PageHeader>

      <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-1 px-5 pb-5 sm:px-8">
        <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">Invoices and reminders</h1>
        <p className="text-lg text-ink">Every reminder, renewal and invoice is already written, most money first. Read one, decide, and the next one comes.</p>
        <p className="flex items-start gap-2 text-muted">
          <Icon name="info" size={20} className="mt-0.5" />
          Nothing is sent: Brévane&apos;s customers are fictional. Approved drafts stay here.
        </p>
      </div>

      <main className="mx-auto grid min-h-0 w-full max-w-[88rem] flex-1 grid-cols-[minmax(0,1fr)] px-5 pb-6 sm:px-8 min-[1000px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        <section aria-labelledby="pile-title" className="flex min-h-0 flex-col gap-4 min-[1000px]:pr-8">
          <h2 id="pile-title" className="sr-only">
            The pile
          </h2>
          <div className="flex flex-col gap-3">
            <Choice
              label="Show"
              options={FILTERS}
              value={filter}
              onChange={(value) => {
                setFilter(value);
                setPicked(null);
              }}
            />
            <div className="flex flex-col gap-2 px-1">
              <p aria-live="polite">
                <span className="font-medium">{plural(toDecide, "draft")} waiting</span>
                <span className="text-muted"> · {handled} handled today</span>
              </p>
              <Level value={toDecide + handled > 0 ? handled / (toDecide + handled) : 0} className="h-2!" />
            </div>
          </div>

          {(error || problem) && (
            <div className="flex flex-col gap-2">
              <Notice>{problem?.message ?? `Live updates paused: ${error}. They resume by themselves.`}</Notice>
              {problem && (
                <Button look="secondary" onClick={problem.retry} className="self-start">
                  Try again
                </Button>
              )}
            </div>
          )}

          <ol className="-mx-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2 pt-1 pb-4 min-[1000px]:-mr-8 min-[1000px]:pr-8">
            {!shown.some(isOpen) && (
              <li className="mb-2 flex items-center gap-3 rounded-block bg-kept-soft px-4 py-3 text-ink">
                <Icon name="check" size={22} className="text-kept" />
                Nothing left to decide here.
              </li>
            )}
            {shown.map((item, i) => {
              const firstHeld = (item.type === "dispute" || item.type === "chain") && !(shown[i - 1]?.type === "dispute" || shown[i - 1]?.type === "chain");
              return (
                <li key={item.id} id={`row-${item.id}`} className="scroll-my-3">
                  {firstHeld && <p className="mt-5 mb-1 px-3 text-sm font-medium text-muted">For a person, never chased automatically</p>}
                  <PileRow item={item} selected={selected?.id === item.id} result={resultOf(item)} onPick={() => pick(item.id)} />
                </li>
              );
            })}
            {filter === "all" && approved.length > 0 && (
              <li className="mt-5">
                <AccountingFiles approved={approved} />
              </li>
            )}
          </ol>
        </section>

        {!selected && (
          <div className="hidden min-[1000px]:flex">
            <div className="card flex w-full flex-col items-center justify-center gap-4 p-10 text-center">
              <span className="grid size-16 place-items-center rounded-full bg-kept-soft text-kept">
                <Icon name="check" size={32} />
              </span>
              <p className="text-2xl font-medium tracking-tight">Nothing left to decide here.</p>
              {filter !== "all" && (
                <Button look="secondary" onClick={() => setFilter("all")}>
                  Show all drafts
                </Button>
              )}
            </div>
          </div>
        )}
        {selected && (
          <div className={`${opened ? "fixed inset-0 z-40 flex" : "hidden"} min-[1000px]:static min-[1000px]:z-auto min-[1000px]:flex min-[1000px]:min-h-0`}>
            <div className="flex w-full min-h-0 flex-col">
              <Sheet key={selected.id} item={selected} result={resultOf(selected)} number={numberOf(selected)} onDecide={decide(selected)} onBack={() => setOpened(false)} />
            </div>
          </div>
        )}
      </main>
    </div>
  );
}
