"use client";

import Link from "next/link";
import { useMemo, type ReactNode } from "react";
import { AgentsMap } from "@/components/agents/AgentsMap";
import { By, type Doer } from "@/components/agents/By";
import { ButtonLink } from "@/components/ui/Button";
import { Icon, type IconName } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { ScrollHint } from "@/components/ui/ScrollHint";
import { Snowflake } from "@/components/ui/Snowflake";
import { IconBadge, Tag, type Tone } from "@/components/ui/Tag";
import type { MondayPoint } from "@/lib/followups/monday";
import {
  invoiceDraftId,
  isApproval,
  reportedOf,
  reviewsOf,
} from "@/lib/followups/live";
import { money } from "@/lib/followups/messages";
import type { DraftKind } from "@/lib/followups/types";
import type { Branch } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";
import { LOOKS } from "./looks";

type StopName = { customerName: string; technician: string; branch: Branch };
export type Written = Record<DraftKind, { count: number; stake: number }>;

const euro = (amount: number) => money(Math.round(amount), "en");
const n = (count: number) => count.toLocaleString("en-GB");

const SOURCE =
  "Calculated by our code from Brévane's own exports. Nothing is sent to anyone.";

/**
 * Marion's Monday: what ran alone, what waits for one click, what only she can do. Then what runs for her.
 * Every figure comes from the drafts, `mondayPoints()` and the events of this demo space.
 */
export function MondayMessage({
  points,
  stakes,
  stops,
  written,
  sorted,
  lateRenewals,
}: {
  points: MondayPoint[];
  stakes: Record<string, { kind: DraftKind; stake: number }>;
  stops: Record<string, StopName>;
  written: Written;
  sorted: { overdue: number; held: number };
  lateRenewals: number;
}) {
  const { events, error } = useLiveEvents("Marion");

  const live = useMemo(() => {
    const reviews = reviewsOf(events);
    const reported = reportedOf(events).filter((r) => stops[r.stopId]);
    const approved = {
      reminder: 0,
      credit_note: 0,
      quote: 0,
      renewal: 0,
      win_back: 0,
    } as Record<DraftKind, number>;
    const approvedStake = {
      reminder: 0,
      credit_note: 0,
      quote: 0,
      renewal: 0,
      win_back: 0,
    } as Record<DraftKind, number>;
    for (const review of reviews.values()) {
      const draft = stakes[review.draftId];
      if (draft && isApproval(review)) {
        approved[draft.kind] += 1;
        approvedStake[draft.kind] += draft.stake;
      }
    }
    const waitingInvoices = reported.filter(
      (r) => !isApproval(reviews.get(invoiceDraftId(r.stopId))),
    );
    const logged = events.filter((e) => e.kind === "breakdown_logged");
    return {
      approved,
      approvedStake,
      reported,
      waitingInvoices,
      calls: logged.length,
      parts: logged.reduce(
        (sum, e) => sum + (e.kind === "breakdown_logged" ? e.parts.length : 0),
        0,
      ),
      grouped: events.filter((e) => e.kind === "stops_grouped").length,
    };
  }, [events, stakes, stops]);

  const left = (kind: DraftKind) => ({
    count: written[kind].count - live.approved[kind],
    stake: written[kind].stake - live.approvedStake[kind],
  });
  const contracts = {
    count: left("renewal").count + left("win_back").count,
    stake: left("renewal").stake + left("win_back").stake,
  };
  const fieldStake = live.waitingInvoices.reduce(
    (sum, r) => sum + r.invoice.totalExclVat,
    0,
  );
  const pricedStake = live.reported.reduce(
    (sum, r) => sum + r.invoice.totalExclVat,
    0,
  );
  const draftCount = Object.values(written).reduce(
    (sum, w) => sum + w.count,
    0,
  );
  const draftStake = Object.values(written).reduce(
    (sum, w) => sum + w.stake,
    0,
  );

  const rows: Row[] = [
    {
      icon: "receipt",
      text: "Invoices from the field",
      count: live.waitingInvoices.length,
      amount: `${euro(fieldStake)} excl. VAT`,
      href: "/office?desk=finance",
    },
    {
      icon: "bell",
      text: "Reminders of overdue invoices",
      count: left("reminder").count,
      amount: `${euro(left("reminder").stake)} incl. VAT`,
      href: "/office?desk=finance",
    },
    {
      icon: "euro",
      text: "Credit notes owed to contract customers",
      count: left("credit_note").count,
      amount: `${euro(left("credit_note").stake)} excl. VAT`,
      href: "/office?desk=finance",
    },
    {
      icon: "calendar",
      text: "Contract renewals and win-backs",
      count: contracts.count,
      amount: `${euro(contracts.stake)} a year`,
      href: "/office?desk=sales",
    },
    {
      icon: "doc",
      text: "Quotes to chase",
      count: left("quote").count,
      amount: `${euro(left("quote").stake)} excl. VAT`,
      href: "/office?desk=sales",
    },
  ];
  const toApprove = rows.filter((row) => row.count > 0);
  const approveCount = toApprove.reduce((sum, row) => sum + row.count, 0);
  const approveStake =
    fieldStake +
    left("reminder").stake +
    left("credit_note").stake +
    contracts.stake +
    left("quote").stake;

  const done: { by: Doer; text: string }[] = [
    ...(live.calls > 0
      ? [
          {
            by: "AI" as const,
            text: `Answered ${n(live.calls)} ${live.calls === 1 ? "call" : "calls"} and logged the breakdown`,
          },
        ]
      : []),
    ...(live.reported.length > 0
      ? [
          {
            by: "AI" as const,
            text: `Read ${n(live.reported.length)} spoken ${live.reported.length === 1 ? "report" : "reports"}: no slip to retype`,
          },
          {
            by: "Code" as const,
            text: `Priced ${live.reported.length === 1 ? "it" : "them"} the same day: ${euro(pricedStake)} excl. VAT`,
          },
        ]
      : []),
    {
      by: "Code",
      text: `Sorted ${n(sorted.overdue)} overdue invoices, and held ${n(sorted.held)} disputes and chains back for a person`,
    },
    {
      by: "Code",
      text: `Wrote ${n(draftCount)} reminders, credit notes, quotes and renewals`,
    },
  ];

  /** The urgent decision first: renewal proposals already late. */
  const decisions = [...points].sort(
    (a, b) => rank(a, lateRenewals) - rank(b, lateRenewals),
  );

  return (
    <div className="relative isolate min-h-dvh overflow-x-clip">
      {/* A pale mint to blue-grey morning: the page is never white, so the white lanes stand out. */}
      <div
        aria-hidden
        className="absolute inset-0 -z-10 bg-linear-to-br from-[#e4f3ec] via-[#edf3f6] to-[#dce6ee]"
      />
      <PageHeader />

      <main className="mx-auto flex max-w-[90rem] flex-col gap-14 px-5 pb-20 sm:px-8">
        <div className="flex flex-col gap-6">
          <div className="flex flex-wrap items-end justify-between gap-x-8 gap-y-2">
            <h1 className="text-4xl leading-[1.05] font-medium tracking-tight sm:text-5xl">
              Marion, your Monday.
            </h1>
            <p className="flex items-center gap-2.5 text-muted">
              <Snowflake size={20} />
              Data of 1 December 2026 · {SOURCE}
            </p>
          </div>
          {error && (
            <Notice>
              Live updates paused: {error} They resume by themselves.
            </Notice>
          )}

          <div
            data-tour="ceo-lanes"
            className="grid grid-cols-[minmax(0,1fr)] items-start gap-5 min-[1000px]:grid-cols-[minmax(0,0.92fr)_minmax(0,1fr)_minmax(0,1.18fr)]"
          >
            <Lane
              tone="kept"
              icon="check"
              title="Done by coldflow.ai"
              count={sorted.overdue + draftCount + live.reported.length + live.calls}
              sum={`tasks, ${euro(draftStake + pricedStake)} prepared`}
              className="bg-kept-soft/70"
            >
              <ul className="flex flex-col gap-3" aria-live="polite">
                {done.map((line) => (
                  <li
                    key={line.text}
                    className="flex flex-col items-start gap-1.5 rounded-block bg-page/75 p-3.5"
                  >
                    <By by={line.by} />
                    <span className="text-ink">{line.text}</span>
                  </li>
                ))}
              </ul>
            </Lane>

            <Lane
              tone="wait"
              icon="hourglass"
              title="For you to approve"
              count={approveCount}
              sum={`drafts, ${euro(approveStake)} at stake`}
              className="card"
            >
              <ul className="-mx-2 flex flex-col">
                {toApprove.map((row) => (
                  <li key={row.text}>
                    <Link
                      href={row.href}
                      className="press group flex items-center gap-3 rounded-block px-2 py-2.5 hover:bg-surface"
                    >
                      <IconBadge name={row.icon} tone="wait" size="sm" />
                      <span className="flex min-w-0 flex-1 flex-col">
                        <span className="text-ink">{row.text}</span>
                        <span className="text-sm text-muted">{row.amount}</span>
                      </span>
                      <span className="figure text-2xl text-wait">
                        {n(row.count)}
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
              <ButtonLink href="/office?desk=finance" className="self-start">
                Open the office
                <Icon name="arrow" size={20} />
              </ButtonLink>
            </Lane>

            <Lane
              tone="plain"
              icon="user"
              title="For you to do"
              count={decisions.length}
              sum="decisions only you can take"
              className="card"
            >
              <ol className="flex flex-col gap-3">
                {decisions.map((point, i) => (
                  <Decision
                    key={point.id}
                    point={point}
                    urgent={i === 0 && point.id === "renew" && lateRenewals > 0}
                    lateRenewals={lateRenewals}
                  />
                ))}
              </ol>
            </Lane>
          </div>
        </div>

        <AgentsMap
          counts={{
            calls: live.calls,
            parts: live.parts,
            grouped: live.grouped,
            reports: live.reported.length,
            priced: live.reported.length,
            drafts: draftCount,
          }}
        />
      </main>
      <ScrollHint target="agents-title" label="Scroll down: what runs for you" />
    </div>
  );
}

type Row = {
  icon: IconName;
  text: string;
  count: number;
  amount: string;
  href: string;
};

const rank = (point: MondayPoint, late: number) =>
  point.id === "renew" && late > 0
    ? 0
    : point.id === "collect"
      ? 1
      : point.id === "renew"
        ? 1.5
        : 2;

/** One lane: its state, its count and its euros, then what it holds. */
function Lane({
  tone,
  icon,
  title,
  count,
  sum,
  className,
  children,
}: {
  tone: Tone;
  icon: IconName;
  title: string;
  count: number;
  sum: string;
  className: string;
  children: ReactNode;
}) {
  const strong =
    tone === "kept" ? "text-kept" : tone === "wait" ? "text-wait" : "text-ink";
  return (
    <section
      aria-label={title}
      className={`flex flex-col gap-4 rounded-card p-5 sm:p-6 ${className}`}
    >
      <header className="flex flex-col items-start gap-3">
        <Tag tone={tone === "plain" ? "plain" : tone} icon={icon}>
          {title}
        </Tag>
        <p className="flex flex-wrap items-baseline gap-x-2.5">
          <span className={`figure text-5xl leading-none font-extralight! ${strong}`}>{n(count)}</span>
          <span className="text-muted">{sum}</span>
        </p>
      </header>
      {children}
    </section>
  );
}

/** One of Marion's decisions: the amount, what to decide, and the calculation one tap away. The urgent one is lifted. */
function Decision({
  point,
  urgent,
  lateRenewals,
}: {
  point: MondayPoint;
  urgent: boolean;
  lateRenewals: number;
}) {
  const look = LOOKS[point.id];
  return (
    <li
      id={point.id}
      className={`flex flex-col gap-2.5 rounded-block p-4 ${urgent ? "relative z-10 -mx-1 bg-page shadow-[0_18px_40px_-16px_rgb(192_52_29/0.35)] ring-2 ring-lost/25" : "bg-surface"}`}
    >
      <span className="flex flex-wrap items-center gap-2">
        {urgent ? (
          <Tag tone="lost" icon="alert">
            Urgent · {n(lateRenewals)} proposals already late
          </Tag>
        ) : (
          <Tag tone={look.tone} icon={look.icon}>
            {look.tag}
          </Tag>
        )}
      </span>
      <p className="flex flex-wrap items-baseline gap-x-2">
        <span
          className={`figure text-3xl font-extralight! ${urgent ? "text-lost" : look.text}`}
        >
          {point.amount}
        </span>
        <span className="text-ink">{point.headline}</span>
      </p>
      {urgent && (
        <p className="text-ink">
          <span className="font-medium">You decide: </span>
          {point.decision}
        </p>
      )}
      <details className="group">
        <summary className="press inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full pr-3 text-sm text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
          <Icon
            name="arrow"
            size={16}
            className="transition-transform duration-200 group-open:rotate-90"
          />
          {urgent ? "How this is calculated" : "What you decide, and the calculation"}
        </summary>
        <div className="mt-1 flex animate-rise flex-col gap-2 border-l-2 border-line pl-4 text-sm">
          {!urgent && (
            <p className="text-base text-ink">
              <span className="font-medium">You decide: </span>
              {point.decision}
            </p>
          )}
          <ul className="flex list-disc flex-col gap-1.5 pl-4 marker:text-muted">
            {point.calculation.map((line) => (
              <li key={line}>{line}</li>
            ))}
          </ul>
          {point.belief && (
            <p className="text-muted">
              {point.belief.who} said “{point.belief.said}” The exports say:{" "}
              {point.belief.exports}
            </p>
          )}
          <p className="text-muted">Source: {point.source}.</p>
          <Link
            href={look.action.href}
            className="press inline-flex min-h-11 items-center gap-1.5 self-start font-medium text-live"
          >
            {look.action.label}
            <Icon name="arrow" size={16} />
          </Link>
        </div>
      </details>
    </li>
  );
}
