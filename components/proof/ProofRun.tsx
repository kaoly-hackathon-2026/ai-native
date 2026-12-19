"use client";

import { useState, type ReactNode } from "react";
import { Button } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { Notice } from "@/components/ui/Notice";
import { Snowflake } from "@/components/ui/Snowflake";
import { Tag } from "@/components/ui/Tag";
import type { ProofResult } from "@/lib/proof/run";
import { Checks } from "./Checks";
import { Invoices } from "./Invoices";

const time = (iso: string) => new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Paris" });

/** Runs the checks on the server when asked, and shows exactly what came back: the count first, then every line behind it. */
export function ProofRun({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<ProofResult | null>(null);
  const [running, setRunning] = useState(false);
  const [failed, setFailed] = useState(false);

  async function run() {
    setRunning(true);
    setFailed(false);
    try {
      const response = await fetch("/api/proof", { method: "POST" });
      if (!response.ok) throw new Error(String(response.status));
      setResult((await response.json()) as ProofResult);
    } catch {
      setFailed(true);
    } finally {
      setRunning(false);
    }
  }

  const passed = result?.checks.filter((check) => check.pass).length ?? 0;
  const all = result?.checks.length ?? 0;
  const allPass = !!result && passed === all;

  return (
    <section className="flex flex-col gap-14">
      <div className="grid items-center gap-x-12 gap-y-8 min-[1000px]:grid-cols-[minmax(0,1fr)_minmax(0,1.1fr)]">
        <div className="flex max-w-xl flex-col items-start gap-5">
          {children}
          <Button onClick={run} disabled={running} className="mt-2 w-full sm:w-auto">
            <Icon name={result ? "replay" : "play"} />
            {running ? "Running the checks…" : result ? "Run the checks again" : "Run the checks"}
          </Button>
          {failed && <Notice>The checks could not run right now. Try again.</Notice>}
        </div>

        <div aria-live="polite" className="grid min-h-48 place-items-center min-[1000px]:min-h-80">
          {result && !running ? (
            <div data-sound-on-show={allPass ? "success" : undefined} className="card @container flex w-full animate-pop flex-col gap-4 p-6 shadow-float sm:p-9">
              <Tag tone={allPass ? "kept" : "lost"} icon={allPass ? "check" : "alert"} className="self-start">
                {allPass ? "Every check passes" : `${all - passed} of ${all} checks fail`}
              </Tag>
              <p className="flex flex-col gap-2">
                <span className={`figure text-[24cqw] whitespace-nowrap ${allPass ? "text-kept" : "text-lost"}`}>
                  {passed} of {all}
                </span>
                <span className="text-lg font-medium">checks pass</span>
              </p>
              <p className="text-sm text-muted">
                Ran on the server at {time(result.ranAt)}, in {result.ms} ms.
              </p>
            </div>
          ) : (
            <span role={running ? "status" : undefined} className="relative grid size-40 place-items-center">
              <span aria-hidden className="dots absolute -inset-10" />
              <Snowflake size={104} lit turn={running} />
              {running && <span className="sr-only">Running the checks…</span>}
            </span>
          )}
        </div>
      </div>

      {result && (
        <>
          <Invoices invoices={result.invoices} />
          <Checks checks={result.checks} />
        </>
      )}
    </section>
  );
}
