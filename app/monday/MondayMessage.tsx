"use client";

import { useMemo } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Block } from "@/components/ui/Card";
import { Icon } from "@/components/ui/Icon";
import { Light } from "@/components/ui/Light";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Snowflake } from "@/components/ui/Snowflake";
import { connectorFor } from "@/lib/accounting";
import { demoSummary, type MondayPoint } from "@/lib/followups/monday";
import { money } from "@/lib/followups/messages";
import type { DraftKind } from "@/lib/followups/types";
import type { Branch } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";

type StopName = { customerName: string; technician: string; branch: Branch };

const euro = (amount: number) => money(amount, "en");
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export function MondayMessage({ points, stakes, stops }: { points: MondayPoint[]; stakes: Record<string, { kind: DraftKind; stake: number }>; stops: Record<string, StopName> }) {
  const { events, error } = useLiveEvents("Marion");
  const summary = useMemo(() => demoSummary(events, stakes), [events, stakes]);
  const reported = summary.reported.filter((r) => stops[r.stopId]);
  const live: Partial<Record<MondayPoint["id"], string>> = {};
  if (summary.reminders.count > 0) live.collect = `This morning the office approved ${plural(summary.reminders.count, "reminder")}: ${euro(summary.reminders.amount)} incl. VAT now chased.`;
  if (summary.contracts.count > 0) live.renew = `This morning the office approved ${plural(summary.contracts.count, "contract proposal")}: ${euro(summary.contracts.amount)} a year.`;
  if (reported.length > 0) {
    const total = reported.reduce((sum, r) => sum + r.exclVat, 0);
    const approved = reported.filter((r) => r.approved).length;
    live.bill = `Today: ${plural(reported.length, "visit")} reported, ${euro(total)} excl. VAT ready to bill the same day${approved > 0 ? `, ${approved} already approved` : ""}.`;
  }
  const latest = reported[0];
  const latestStop = latest ? stops[latest.stopId] : null;
  /** The light leans coral while the week only shows leaks, and green once something was kept today. */
  const kept = Object.keys(live).length;

  return (
    <div className="relative isolate overflow-x-clip">
      {/* A pale mint to blue-grey sky, as on a cold morning. */}
      <div aria-hidden className="absolute inset-x-0 top-0 -z-20 h-[44rem] bg-linear-to-b from-glow-high/20 via-surface to-transparent" />
      <PageHeader />
      <main className="mx-auto flex max-w-2xl flex-col gap-14 px-5 pt-4 pb-24 sm:px-8 sm:pt-8">
        <header className="stagger relative flex flex-col gap-6">
          <Light level={kept > 0 ? 0.85 : 0.15} className="-inset-x-16 -top-10 -z-10 h-80 opacity-70 sm:-inset-x-32" />
          <p className="glass-thin flex items-center gap-3 self-start rounded-[1.75rem] py-1.5 pr-5 pl-2 text-ink">
            <span className="grid size-9 place-items-center rounded-full bg-page">
              <Snowflake size={22} />
            </span>
            From coldflow.ai to Marion, 1 December 2026
          </p>
          <h1 className="text-5xl leading-[1.02] font-medium tracking-tight text-balance sm:text-7xl">Marion, three things this week.</h1>
          {latest && latestStop ? (
            <p data-sound-on-show="open" className="card flex items-start gap-4 p-5 text-lg">
              <span className="relative mt-2 grid size-3 shrink-0 place-items-center" aria-hidden>
                <span className="absolute inset-0 rounded-full bg-accent motion-safe:animate-ring" />
                <span className="size-3 rounded-full bg-accent" />
              </span>
              <span>
                Just now, {latestStop.technician} reported a visit at {latestStop.customerName}: <span className="font-medium">{euro(latest.exclVat)} excl. VAT</span>,{" "}
                {latest.approved ? `approved, in the file for ${connectorFor(latestStop.branch).software}.` : "waiting for approval in the office."}
              </span>
            </p>
          ) : (
            <p className="max-w-lg text-xl text-ink">Where money leaks, how much, and what to decide. Each figure shows its calculation.</p>
          )}
        </header>

        {error && <Notice>Live updates paused: {error}. They resume by themselves.</Notice>}

        <ol className="flex flex-col gap-16">
          {points.map((point, i) => (
            <li key={point.id} className="flex flex-col gap-5">
              <p className="flex items-center gap-3 text-muted">
                <span className="grid size-9 place-items-center rounded-full bg-surface font-medium text-ink">{i + 1}</span>
                of {points.length}
              </p>
              <h2 className="flex flex-col gap-3">
                <span className="figure text-[clamp(3.5rem,17vw,7rem)] text-alert">{point.amount}</span>{" "}
                <span className="max-w-xl text-2xl leading-snug tracking-tight text-balance sm:text-3xl">{point.headline}</span>
              </h2>
              <Block className="flex flex-col gap-1">
                <span className="text-muted">Decision</span>
                <span className="text-lg">{point.decision}</span>
              </Block>
              {live[point.id] && (
                <p data-sound-on-show="tick" className="flex animate-rise items-start gap-3 text-lg">
                  <span className="mt-0.5 grid size-7 shrink-0 place-items-center rounded-full bg-glow-high text-ink">
                    <Icon name="check" size={18} />
                  </span>
                  {live[point.id]}
                </p>
              )}
              {point.belief && (
                <p className="max-w-xl text-muted">
                  {point.belief.who} told us: <q>{point.belief.said}</q> The exports say: {point.belief.exports}
                </p>
              )}
              <details className="group">
                <summary className="press inline-flex min-h-11 cursor-pointer list-none items-center gap-2 rounded-full pr-4 text-muted hover:text-ink [&::-webkit-details-marker]:hidden">
                  <Icon name="arrow" size={18} className="transition-transform duration-200 group-open:rotate-90" />
                  See the calculation
                </summary>
                <div className="mt-2 flex animate-rise flex-col gap-3 border-l border-line pl-5">
                  <ul className="flex flex-col gap-2">
                    {point.calculation.map((line) => (
                      <li key={line}>{line}</li>
                    ))}
                  </ul>
                  <p className="text-muted">Source: {point.source}.</p>
                </div>
              </details>
            </li>
          ))}
        </ol>

        <ButtonLink href="/office" className="w-full sm:w-auto sm:self-start">
          Open the drafts
          <Icon name="arrow" size={20} />
        </ButtonLink>
      </main>
    </div>
  );
}
