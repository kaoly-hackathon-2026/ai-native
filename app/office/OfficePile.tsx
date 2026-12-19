"use client";

import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button, ButtonLink } from "@/components/ui/Button";
import { Choice } from "@/components/ui/Choice";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import { nextNumber } from "@/lib/accounting";
import type { StopInfo } from "@/lib/followups/facts";
import { approvalOrder, invoiceDraftId, isApproval, reportedOf, reviewsOf, type Review } from "@/lib/followups/live";
import type { Draft, DraftKind, SetAside } from "@/lib/followups/types";
import { bringIntoView } from "@/lib/scroll";
import { play } from "@/lib/sound";
import type { Branch, LiveEvent } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";
import { AccountingFiles, type Approved } from "./AccountingFiles";
import { euro, itemsOf, type Item } from "./items";
import { PileRow } from "./PileRow";
import { Sheet } from "./Sheet";

export type Desk = "finance" | "sales";
export type Written = Record<DraftKind, { count: number; stake: number }>;
type Lane = "done" | "approve" | "do";
type Suggested = Extract<LiveEvent, { kind: "suggestion_answered" }>;

const n = (count: number) => count.toLocaleString("en-GB");
const whole = (amount: number) => euro(Math.round(amount));

/** Each desk sees its own drafts: finance the money owed, sales the money to win. */
const DESKS: Record<Desk, { title: string; person: string; kinds: DraftKind[] }> = {
  finance: { title: "Finance desk", person: "Chief Financial Officer", kinds: ["reminder", "credit_note"] },
  sales: { title: "Sales desk", person: "Sales Director", kinds: ["quote", "renewal", "win_back"] },
};

const inDesk = (desk: Desk, item: Item) => {
  if (item.type === "draft") return DESKS[desk].kinds.includes(item.draft.kind);
  return desk === "finance";
};

const stakeOf = (item: Item) => {
  if (item.type === "invoice") return item.reported.invoice.totalExclVat;
  if (item.type === "draft") return item.draft.stake;
  if (item.type === "dispute") return item.dispute.invoice.inclVat;
  return item.chain.inclVat;
};

/** Drafts alike enough to approve together: the same kind, the same number of past reminders. Disputes are never in the pile to approve. */
const alike = (a: Item, b: Item) => a.type === "draft" && b.type === "draft" && a.draft.kind === b.draft.kind && a.draft.later === b.draft.later;

/** The office: two desks, three lanes. What coldflow.ai did, what waits for one click, what a person does. Nothing is sent. */
export function OfficePile({
  desk,
  drafts,
  written,
  setAside,
  stops,
  lastInvoiceNumber,
}: {
  desk: Desk;
  drafts: Draft[];
  written: Written;
  setAside: SetAside;
  stops: Record<string, StopInfo>;
  lastInvoiceNumber: Record<Branch, string>;
}) {
  const router = useRouter();
  const { events, error, send } = useLiveEvents("Office");
  const [lane, setLane] = useState<Lane>("approve");
  const [picked, setPicked] = useState<string | null>(null);
  /** On a phone the sheet opens over the list. */
  const [opened, setOpened] = useState(false);
  const [batching, setBatching] = useState(false);
  const [problem, setProblem] = useState<{ message: string; retry: () => void } | null>(null);

  const reviews = useMemo(() => reviewsOf(events), [events]);
  const invoices = useMemo(
    () =>
      reportedOf(events).flatMap((r) => {
        const stop = stops[r.stopId];
        return stop ? [{ ...r, stop }] : [];
      }),
    [events, stops],
  );
  const order = useMemo(() => approvalOrder(events, (stopId) => stops[stopId]?.branch ?? null), [events, stops]);
  const items = useMemo(() => itemsOf(invoices, drafts, setAside).filter((item) => inDesk(desk, item)), [invoices, drafts, setAside, desk]);
  const suggestions = useMemo(() => {
    const latest = new Map(events.filter((e): e is Suggested => e.kind === "suggestion_answered").map((e) => [e.stopId, e]));
    return [...latest.values()].filter((e) => e.answer === "interested" && stops[e.stopId]).reverse();
  }, [events, stops]);

  const resultOf = (item: Item) => reviews.get(item.id)?.action ?? null;
  const decidable = (item: Item) => item.type === "invoice" || item.type === "draft";
  const isOpen = (item: Item) => decidable(item) && !resultOf(item);

  const toApprove = items.filter(decidable);
  const open = toApprove.filter(isOpen);
  const held = items.filter((item) => !decidable(item));
  const shown: Item[] = lane === "approve" ? toApprove : lane === "do" ? held : [];
  const selected = shown.find((item) => item.id === picked) ?? shown.find(isOpen) ?? (lane === "do" ? (shown[0] ?? null) : null);
  const likeThis = selected && isOpen(selected) ? open.filter((item) => alike(item, selected)) : [];

  const numberOf = (item: Item) => (item.type === "invoice" && order.has(item.reported.stopId) ? nextNumber(lastInvoiceNumber[item.stop.branch], order.get(item.reported.stopId) ?? 0) : null);
  const approved: Approved[] = invoices.flatMap((r) => {
    const number = order.has(r.stopId) ? nextNumber(lastInvoiceNumber[r.stop.branch], order.get(r.stopId) ?? 0) : null;
    return number && isApproval(reviews.get(invoiceDraftId(r.stopId))) ? [{ reported: r, stop: r.stop, number }] : [];
  });

  /** What ran with nobody, counted from the drafts the code wrote and the events of this demo space. */
  const priced = invoices.reduce((sum, r) => sum + r.invoice.totalExclVat, 0);
  const sum = (kinds: DraftKind[]) => kinds.reduce((total, kind) => ({ count: total.count + written[kind].count, stake: total.stake + written[kind].stake }), { count: 0, stake: 0 });
  const done: { by: "AI" | "Code"; icon: IconName; text: string }[] =
    desk === "finance"
      ? [
          ...(invoices.length > 0
            ? [
                { by: "AI" as const, icon: "mic" as IconName, text: `Read ${n(invoices.length)} spoken ${invoices.length === 1 ? "report" : "reports"} from the field: no slip to retype` },
                { by: "Code" as const, icon: "receipt" as IconName, text: `Priced ${invoices.length === 1 ? "it" : "them"} the same day: ${euro(priced)} excl. VAT` },
              ]
            : []),
          { by: "Code", icon: "bell", text: `Wrote ${n(written.reminder.count)} reminders of overdue invoices, ${euro(written.reminder.stake)} incl. VAT, most money first` },
          { by: "Code", icon: "euro", text: `Priced ${n(written.credit_note.count)} credit notes for visits billed above the contract` },
          { by: "Code", icon: "user", text: `Held back ${n(setAside.disputes.length)} disputed invoices and ${n(setAside.chains.length)} chains for a person` },
        ]
      : [
          { by: "Code", icon: "calendar", text: `Wrote ${n(written.renewal.count)} renewal proposals at 2026 prices, ${euro(written.renewal.stake)} a year` },
          { by: "Code", icon: "calendar", text: `Wrote ${n(written.win_back.count)} offers to customers whose contract lapsed, ${euro(written.win_back.stake)} a year` },
          { by: "Code", icon: "doc", text: `Wrote ${n(written.quote.count)} follow-ups of quotes waiting for an answer, ${euro(written.quote.stake)} excl. VAT` },
        ];
  const doneTotal = desk === "finance" ? { count: invoices.length + sum(["reminder", "credit_note"]).count, stake: priced + sum(["reminder", "credit_note"]).stake } : sum(["quote", "renewal", "win_back"]);
  const doCount = desk === "finance" ? held.length : suggestions.length;
  const doStake = desk === "finance" ? held.reduce((total, item) => total + stakeOf(item), 0) : suggestions.reduce((total, s) => total + (s.suggestion.indicativeAmount ?? 0), 0);

  const lanes: { id: Lane; tone: Tone; icon: IconName; title: string; count: number; amount: string }[] = [
    { id: "done", tone: "kept", icon: "check", title: "Done by coldflow.ai", count: doneTotal.count, amount: `${whole(doneTotal.stake)} prepared` },
    { id: "approve", tone: "wait", icon: "hourglass", title: "For you to approve", count: open.length, amount: `${whole(open.reduce((total, item) => total + stakeOf(item), 0))} at stake` },
    { id: "do", tone: "plain", icon: "user", title: "For you to do", count: doCount, amount: doCount > 0 ? `${whole(doStake)}${desk === "sales" ? " indicative" : " held"}` : "nothing today" },
  ];

  const pick = (id: string) => {
    setPicked(id);
    setOpened(true);
  };

  const save = async (item: Item, action: Review["action"], text?: string) => {
    try {
      await send({ kind: "draft_reviewed", draftId: item.id, action, text: text ?? null });
    } catch {
      throw new Error("not saved");
    }
  };

  const goNext = (after: Item, skip: Set<string>) => {
    const at = shown.indexOf(after);
    const next = [...shown.slice(at + 1), ...shown.slice(0, at)].find((other) => !skip.has(other.id) && isOpen(other));
    setPicked(next?.id ?? null);
    if (next) bringIntoView(document.getElementById(`row-${next.id}`), "nearest");
  };

  /** Saved first, then the sound and the next draft: nothing looks approved before it is. */
  const decide = (item: Item) => async (action: Review["action"], text?: string) => {
    setProblem(null);
    try {
      await save(item, action, text);
    } catch {
      setProblem({ message: "This decision was not saved. Check the connection and try again.", retry: () => void decide(item)(action, text).catch(() => {}) });
      throw new Error("not saved");
    }
    if (action !== "dismissed") play("success");
    goNext(item, new Set([item.id]));
  };

  /** One click for drafts of one kind: each is saved in turn, and the count shows what really went through. */
  const approveAlike = async (list: Item[]) => {
    setProblem(null);
    setBatching(true);
    const doneIds = new Set<string>();
    try {
      for (const item of list) {
        await save(item, "approved");
        doneIds.add(item.id);
      }
      play("success");
      const last = list[list.length - 1];
      if (last) goNext(last, doneIds);
    } catch {
      const left = list.filter((item) => !doneIds.has(item.id));
      setProblem({ message: `${n(doneIds.size)} of ${n(list.length)} approved. The others were not saved: try again.`, retry: () => void approveAlike(left) });
    } finally {
      setBatching(false);
    }
  };

  return (
    <div className="relative isolate flex min-h-dvh flex-col min-[1000px]:h-dvh min-[1000px]:overflow-hidden">
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-b from-[#e7f0f5] to-[#eef3f6]" />
      <PageHeader>
        <ButtonLink look="quiet" href="/monday" className="text-ink">
          <Icon name="back" size={18} />
          Marion&apos;s page
        </ButtonLink>
      </PageHeader>

      <div className="mx-auto flex w-full max-w-[88rem] flex-col gap-4 px-5 pb-4 sm:px-8">
        <div className="flex flex-wrap items-end justify-between gap-x-6 gap-y-3">
          <div className="flex flex-col gap-1">
            <h1 className="text-4xl font-medium tracking-tight">{DESKS[desk].title}</h1>
            <p className="flex items-center gap-2 text-muted">
              <Icon name="info" size={18} />
              Nothing is sent: Brévane&apos;s customers are fictional. Approved drafts stay here.
            </p>
          </div>
          <Choice
            label="Desk"
            options={[
              { value: "finance", text: "Finance · CFO" },
              { value: "sales", text: "Sales · Sales Director" },
            ]}
            value={desk}
            onChange={(value) => {
              setPicked(null);
              setLane("approve");
              router.replace(`/office?desk=${value}`, { scroll: false });
            }}
          />
        </div>

        <div role="tablist" aria-label="Lanes" className="grid grid-cols-[minmax(0,1fr)] gap-2 min-[1000px]:grid-cols-3">
          {lanes.map((l) => {
            const active = lane === l.id;
            const strong = l.tone === "kept" ? "text-kept" : l.tone === "wait" ? "text-wait" : "text-ink";
            return (
              <button
                key={l.id}
                type="button"
                role="tab"
                aria-selected={active}
                onClick={() => {
                  setLane(l.id);
                  setPicked(null);
                }}
                className={`press flex items-center justify-between gap-3 rounded-block px-4 py-3 text-left transition-[background,box-shadow] ${active ? "bg-page shadow-card ring-2 ring-ink/80" : "bg-page/55 hover:bg-page/80"}`}
              >
                <span className="flex flex-col items-start gap-1">
                  <Tag tone={l.tone} icon={l.icon}>
                    {l.title}
                  </Tag>
                  <span className="pl-1 text-sm text-muted">{l.amount}</span>
                </span>
                <span className={`figure text-4xl leading-none font-extralight! ${strong}`}>{n(l.count)}</span>
              </button>
            );
          })}
        </div>

        {(error || problem) && (
          <div className="flex flex-wrap items-center gap-2">
            <Notice>{problem?.message ?? `Live updates paused: ${error} They resume by themselves.`}</Notice>
            {problem && (
              <Button look="secondary" onClick={problem.retry}>
                Try again
              </Button>
            )}
          </div>
        )}
      </div>

      <main className="mx-auto grid min-h-0 w-full max-w-[88rem] flex-1 grid-cols-[minmax(0,1fr)] px-5 pb-6 sm:px-8 min-[1000px]:grid-cols-[minmax(0,5fr)_minmax(0,6fr)] xl:grid-cols-[minmax(0,2fr)_minmax(0,3fr)]">
        {lane === "done" && (
          <section aria-label="Done by coldflow.ai" className="flex min-h-0 flex-col gap-3 overflow-y-auto min-[1000px]:col-span-2 min-[1000px]:max-w-3xl">
            <ul className="flex flex-col gap-2">
              {done.map((line) => (
                <li key={line.text} className="flex items-center gap-3.5 rounded-block bg-page/70 px-4 py-3">
                  <IconBadge name={line.icon} tone="kept" size="sm" />
                  <span className="min-w-0 flex-1 text-ink">{line.text}</span>
                  {line.by === "AI" ? (
                    <Tag icon="spark" className="bg-ink! text-on-ink!">
                      AI
                    </Tag>
                  ) : (
                    <Tag icon="keyboard" className="bg-page! shadow-card">
                      Code
                    </Tag>
                  )}
                </li>
              ))}
            </ul>
            {desk === "finance" && approved.length > 0 && <AccountingFiles approved={approved} />}
          </section>
        )}

        {lane === "do" && desk === "sales" && (
          <section aria-label="For you to do" className="flex min-h-0 flex-col gap-2 overflow-y-auto min-[1000px]:col-span-2 min-[1000px]:max-w-3xl">
            {suggestions.length === 0 && (
              <p className="flex items-center gap-3 rounded-block bg-page/70 px-4 py-3 text-ink">
                <Icon name="check" size={22} className="text-kept" />
                No customer said yes to a suggestion yet. When one does on a technician&apos;s phone, you call them back here.
              </p>
            )}
            {suggestions.map((s) => {
              const stop = stops[s.stopId];
              return (
              <article key={s.stopId} className="card flex flex-wrap items-center gap-3.5 p-4">
                <IconBadge name="phone" size="sm" />
                <span className="flex min-w-0 flex-1 flex-col">
                  <span className="font-medium">{stop?.customerName}</span>
                  <span className="text-muted">
                    Said yes to {s.suggestion.title.toLowerCase()} with {stop?.technician}
                  </span>
                </span>
                <Tag tone="wait" icon="phone">
                  Call back with a quote
                </Tag>
              </article>
              );
            })}
          </section>
        )}

        {shown.length > 0 && (
          <>
            <section aria-label={lane === "approve" ? "For you to approve" : "For you to do"} className="flex min-h-0 flex-col min-[1000px]:pr-8">
              <ol className="-mx-2 flex min-h-0 flex-1 flex-col gap-0.5 overflow-y-auto overscroll-contain px-2 pt-1 pb-4 min-[1000px]:-mr-8 min-[1000px]:pr-8">
                {lane === "approve" && open.length === 0 && (
                  <li className="mb-2 flex items-center gap-3 rounded-block bg-kept-soft px-4 py-3 text-ink">
                    <Icon name="check" size={22} className="text-kept" />
                    Nothing left to approve here.
                  </li>
                )}
                {shown.map((item) => (
                  <li key={item.id} id={`row-${item.id}`} className="scroll-my-3">
                    <PileRow item={item} selected={selected?.id === item.id} result={resultOf(item)} onPick={() => pick(item.id)} />
                  </li>
                ))}
              </ol>
            </section>

            {selected && (
              <div
                data-tour={lane === "approve" ? "office-approve" : undefined}
                className={`${opened ? "fixed inset-0 z-40 flex" : "hidden"} flex-col gap-3 bg-page min-[1000px]:static min-[1000px]:z-auto min-[1000px]:flex min-[1000px]:min-h-0 min-[1000px]:bg-transparent`}
              >
                <div className="flex min-h-0 w-full flex-1 flex-col">
                  <Sheet key={selected.id} item={selected} result={resultOf(selected)} number={numberOf(selected)} onDecide={decide(selected)} onBack={() => setOpened(false)} />
                </div>
                {likeThis.length > 1 && (
                  <Button look="secondary" disabled={batching} onClick={() => void approveAlike(likeThis)} className="mx-5 mb-4 self-start min-[1000px]:mx-0 min-[1000px]:mb-0">
                    <Icon name="check" size={20} />
                    Approve the {n(likeThis.length)} like this one
                  </Button>
                )}
              </div>
            )}
          </>
        )}
      </main>
    </div>
  );
}
