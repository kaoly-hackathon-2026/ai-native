"use client";

import { useMemo } from "react";
import { ButtonLink } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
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

  return (
    <>
      <PageHeader />
      <main className="mx-auto flex max-w-2xl flex-col gap-10 px-5 pt-6 pb-20 sm:px-8">
        <header className="flex flex-col gap-4">
          <p className="text-muted">From coldflow.ai to Marion, 1 December 2026</p>
          <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">Marion, three things this week.</h1>
          {latest && latestStop ? (
            <p className="text-lg">
              Just now, {latestStop.technician} reported a visit at {latestStop.customerName}: <span className="font-medium">{euro(latest.exclVat)} excl. VAT</span>,{" "}
              {latest.approved ? `approved, in the file for ${connectorFor(latestStop.branch).software}.` : "waiting for approval in the office."}
            </p>
          ) : (
            <p className="text-lg text-muted">Where money leaks, how much, and what to decide. Each figure shows its calculation.</p>
          )}
        </header>

        {error && <Notice>Live updates paused: {error}. They resume by themselves.</Notice>}

        <ol className="flex flex-col gap-10">
          {points.map((point, i) => (
            <li key={point.id} className="flex flex-col gap-3 border-t border-line pt-8">
              <p className="text-muted">{i + 1}</p>
              <h2 className="text-2xl leading-snug tracking-tight text-balance sm:text-3xl">
                <span className="font-medium text-alert">{point.amount}</span> {point.headline}
              </h2>
              <p className="text-lg">
                <span className="font-medium">Decision: </span>
                {point.decision}
              </p>
              {live[point.id] && <p className="text-lg text-accent">{live[point.id]}</p>}
              {point.belief && (
                <p className="text-muted">
                  {point.belief.who} told us: <q>{point.belief.said}</q> The exports say: {point.belief.exports}
                </p>
              )}
              <details className="mt-1">
                <summary className="cursor-pointer text-muted hover:text-ink">See the calculation</summary>
                <ul className="mt-3 flex list-disc flex-col gap-2 pl-5">
                  {point.calculation.map((line) => (
                    <li key={line}>{line}</li>
                  ))}
                </ul>
                <p className="mt-3 text-muted">Source: {point.source}.</p>
              </details>
            </li>
          ))}
        </ol>

        <ButtonLink href="/office" className="w-full sm:w-auto sm:self-start">
          Open the drafts
        </ButtonLink>
      </main>
    </>
  );
}
