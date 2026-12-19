"use client";

import { useMemo } from "react";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { PageHeader } from "@/components/ui/PageHeader";
import { Snowflake } from "@/components/ui/Snowflake";
import { connectorFor } from "@/lib/accounting";
import { demoSummary, type MondayPoint } from "@/lib/followups/monday";
import { money } from "@/lib/followups/messages";
import type { DraftKind } from "@/lib/followups/types";
import type { Branch } from "@/lib/types";
import { useLiveEvents } from "@/lib/use-live-events";
import { Decision } from "./Decision";
import { LOOKS } from "./looks";

type StopName = { customerName: string; technician: string; branch: Branch };

const euro = (amount: number) => money(amount, "en");
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

const SOURCE = "Calculated by our code from Brévane's own exports. Nothing is sent to anyone.";

/** Marion's Monday: a message she received, three amounts, three decisions. Every figure comes from `mondayPoints()`. */
export function MondayMessage({ points, stakes, stops }: { points: MondayPoint[]; stakes: Record<string, { kind: DraftKind; stake: number }>; stops: Record<string, StopName> }) {
  const { events, error } = useLiveEvents("Marion");
  /** What already happened in this demo space: the message knows it. */
  const trace = useMemo(() => {
    const summary = demoSummary(events, stakes);
    const reported = summary.reported.filter((r) => stops[r.stopId]);
    const lines: string[] = [];
    const latest = reported[0];
    const stop = latest ? stops[latest.stopId] : undefined;
    if (latest && stop) {
      lines.push(
        `Just now, ${stop.technician} reported a visit at ${stop.customerName}: ${euro(latest.exclVat)} excl. VAT, ${latest.approved ? `approved, in the file for ${connectorFor(stop.branch).software}.` : "waiting for approval in the office."}`,
      );
    }
    if (reported.length > 1) {
      const total = reported.reduce((sum, r) => sum + r.exclVat, 0);
      lines.push(`Today: ${plural(reported.length, "visit")} reported, ${euro(total)} excl. VAT ready to bill the same day.`);
    }
    if (summary.reminders.count > 0) lines.push(`This morning the office approved ${plural(summary.reminders.count, "reminder")}: ${euro(summary.reminders.amount)} incl. VAT now chased.`);
    if (summary.contracts.count > 0) lines.push(`This morning the office approved ${plural(summary.contracts.count, "contract proposal")}: ${euro(summary.contracts.amount)} a year.`);
    if (summary.quotes.count > 0) lines.push(`This morning the office approved ${plural(summary.quotes.count, "quote")}.`);
    return lines;
  }, [events, stakes, stops]);

  return (
    <div className="relative isolate min-h-dvh overflow-x-clip">
      {/* A pale mint to blue-grey morning: the page is never white, so the white message stands out. */}
      <div aria-hidden className="absolute inset-0 -z-10 bg-linear-to-br from-[#e4f3ec] via-[#edf3f6] to-[#dce6ee]" />
      <PageHeader />

      <main className="mx-auto grid max-w-7xl gap-10 px-5 pb-20 sm:px-8 min-[1000px]:grid-cols-[minmax(0,1fr)_minmax(0,1.9fr)] min-[1000px]:gap-14">
        <aside className="flex flex-col gap-7 min-[1000px]:sticky min-[1000px]:top-6 min-[1000px]:self-start">
          <p className="flex items-center gap-3 text-muted">
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-page shadow-card">
              <Snowflake size={22} />
            </span>
            <span>
              <span className="font-medium text-ink">coldflow.ai</span> to Marion · Monday 1 December 2026
            </span>
          </p>

          <h1 className="text-5xl leading-[1.02] font-medium tracking-tight text-balance min-[1000px]:text-[3.5rem]">Marion, three things this week.</h1>

          {trace.length > 0 && (
            <ul data-sound-on-show="tick" aria-live="polite" className="flex animate-rise flex-col gap-2 rounded-block bg-kept-soft p-4">
              {trace.map((line) => (
                <li key={line} className="flex items-start gap-3 text-ink">
                  <span aria-hidden className="mt-0.5 grid size-6 shrink-0 place-items-center rounded-full bg-kept text-on-ink">
                    <Icon name="check" size={16} className="stroke-[2.5]" />
                  </span>
                  {line}
                </li>
              ))}
            </ul>
          )}

          <nav aria-label="The three amounts">
            <ol className="flex flex-col">
              {points.map((point) => {
                const look = LOOKS[point.id];
                return (
                  <li key={point.id} className="border-t border-ink/10 first:border-t-0">
                    <a
                      href={`#${point.id}`}
                      className="group flex items-center justify-between gap-4 py-3.5 min-[1000px]:flex-col min-[1000px]:items-start min-[1000px]:gap-1.5"
                    >
                      <span className={`figure text-[2rem] font-extralight! sm:text-5xl ${look.text}`}>{point.amount}</span>
                      <span className="flex items-center gap-1.5 text-right whitespace-nowrap text-ink min-[1000px]:text-left">
                        <Icon name={look.icon} size={18} className={look.text} />
                        {look.summary}
                        <Icon name="down" size={18} className="hidden text-muted sm:block transition-transform group-hover:translate-y-0.5" />
                      </span>
                    </a>
                  </li>
                );
              })}
            </ol>
          </nav>

          <p className="hidden text-muted min-[1000px]:block">{SOURCE}</p>
        </aside>

        <div className="flex min-w-0 flex-col gap-8">
          {error && <Notice>Live updates paused: {error}. They resume by themselves.</Notice>}
          {points.map((point, i) => (
            <Decision key={point.id} point={point} index={i + 1} />
          ))}
          <p className="text-muted min-[1000px]:hidden">{SOURCE}</p>
        </div>
      </main>
    </div>
  );
}
