"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { Notice } from "@/components/ui/Notice";
import type { ProofCheck, ProofResult } from "@/lib/proof/run";

const GROUPS: { group: ProofCheck["group"]; title: string }[] = [
  { group: "invoices", title: "Brévane's real invoices" },
  { group: "reference", title: "Reference cases" },
  { group: "data", title: "Traps in the data" },
];

const GAP_TEXT: Record<string, string> = {
  "contract ignored": "Billed as if there were no contract",
  "machine unknown": "Machine not named on the report",
  "labour forgotten": "Labour left off the invoice",
  "part missing from the parts log": "Part on the invoice, not in the parts log",
};

const time = (iso: string) =>
  new Date(iso).toLocaleString("en-GB", { day: "numeric", month: "long", hour: "2-digit", minute: "2-digit", second: "2-digit", timeZone: "Europe/Paris" });

/** Runs the checks on the server when asked, and shows exactly what came back. */
export function ProofRun() {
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

  const passed = result?.checks.filter((c) => c.pass).length ?? 0;

  return (
    <section className="flex flex-col gap-10">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:gap-6">
        <Button onClick={run} disabled={running} className="w-full shrink-0 whitespace-nowrap sm:w-auto">
          {running ? "Running the checks…" : result ? "Run the checks again" : "Run the checks"}
        </Button>
        {result && (
          <p className="text-muted" aria-live="polite">
            Ran on the server at {time(result.ranAt)}, in {result.ms} ms. {passed} of {result.checks.length} checks pass.
          </p>
        )}
      </div>

      {failed && <Notice>The checks could not run right now. Try again.</Notice>}

      {result && (
        <>
          <div className="flex flex-col gap-4">
            <p className="text-3xl font-medium tracking-tight sm:text-4xl">
              Paris: {result.invoices.paris.matched} of {result.invoices.paris.total} real invoices reproduced to the euro.
            </p>
            {result.invoices.lyonContractIgnored > 0 && (
              <p className="max-w-3xl text-lg">
                {result.invoices.lyonContractIgnored} Lyon invoices charged contract customers for what their contract includes. The engine is right: that is money
                to give back, not an error of ours.
              </p>
            )}
          </div>

          <InvoiceTable result={result} />

          {GROUPS.map(({ group, title }) => (
            <div key={group} className="flex flex-col gap-3">
              <h2 className="text-xl font-medium tracking-tight">{title}</h2>
              <ul className="border-t border-line">
                {result.checks.filter((c) => c.group === group).map((check) => (
                  <CheckLine key={check.title} check={check} />
                ))}
              </ul>
            </div>
          ))}
        </>
      )}
    </section>
  );
}

function CheckLine({ check }: { check: ProofCheck }) {
  return (
    <li className="grid gap-x-6 gap-y-1 border-b border-line py-4 md:grid-cols-[1fr_auto]">
      <div className="flex flex-col gap-1">
        <p className="font-medium">{check.title}</p>
        <p className="text-muted">
          Expected {check.expected}. Got {check.obtained}.
        </p>
        <p className="text-sm text-muted">
          Read from {check.source} · {check.ms} ms
        </p>
      </div>
      <p className={`font-medium md:text-right ${check.pass ? "text-ink" : "text-alert"}`}>{check.pass ? "Pass" : "Fail"}</p>
    </li>
  );
}

function InvoiceTable({ result }: { result: ProofResult }) {
  const { rows, gaps, overbilled, underbilled } = result.invoices;
  return (
    <div className="grid gap-10 lg:grid-cols-2">
      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-medium tracking-tight">Within €1 of Brévane&apos;s invoice</h2>
        <table className="w-full text-left">
          <thead className="text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-normal">Branch</th>
              <th className="py-2 font-normal">Contract</th>
              <th className="py-2 text-right font-normal">Reproduced</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={`${row.branch} ${row.plan}`} className="border-b border-line">
                <td className="py-2">{row.branch}</td>
                <td className="py-2">{row.plan}</td>
                <td className="py-2 text-right tabular-nums">
                  {row.matched} of {row.total}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div className="flex flex-col gap-3">
        <h2 className="text-xl font-medium tracking-tight">Why the others differ</h2>
        <table className="w-full text-left">
          <thead className="text-muted">
            <tr className="border-b border-line">
              <th className="py-2 font-normal">Reason</th>
              <th className="py-2 pl-4 text-right font-normal">Paris</th>
              <th className="py-2 pl-4 text-right font-normal">Lyon</th>
            </tr>
          </thead>
          <tbody>
            {gaps.map((g) => (
              <tr key={g.gap} className="border-b border-line">
                <td className="py-2">{GAP_TEXT[g.gap] ?? g.gap}</td>
                <td className="py-2 pl-4 text-right tabular-nums">{g.paris}</td>
                <td className="py-2 pl-4 text-right tabular-nums">{g.lyon}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <p className="text-muted">
          Where the machine is known, Brévane billed €{overbilled.toLocaleString("en-GB")} more than its own rules allow, and €{underbilled.toLocaleString("en-GB")} less.
          When a report does not name the machine, the engine applies the contract in the customer&apos;s favour and asks a person.
        </p>
      </div>
    </div>
  );
}
