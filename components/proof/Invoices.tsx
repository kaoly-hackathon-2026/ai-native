import type { CSSProperties } from "react";
import type { ProofResult } from "@/lib/proof/run";

const GAP_TEXT: Record<string, string> = {
  "contract ignored": "Billed as if there were no contract",
  "machine unknown": "Machine not named on the report",
  "labour forgotten": "Labour left off the invoice",
  "part missing from the parts log": "Part on the invoice, not in the parts log",
};

/** The 300 real invoices: how many the engine reproduces, and why the others differ. Every figure comes from the run. */
export function Invoices({ invoices }: { invoices: ProofResult["invoices"] }) {
  const { rows, gaps, overbilled, underbilled, paris, lyonContractIgnored } = invoices;
  return (
    <div className="flex flex-col gap-8">
      <div className="flex max-w-3xl flex-col gap-3">
        <h2 className="text-4xl font-medium tracking-tight text-balance">
          Paris: {paris.matched} of {paris.total} real invoices reproduced to the euro.
        </h2>
        {lyonContractIgnored > 0 && (
          <p className="text-lg text-pretty">
            {lyonContractIgnored} Lyon invoices charged contract customers for what their contract includes. The engine is right: that is money to give back, not an error of ours.
          </p>
        )}
      </div>

      <div className="grid items-start gap-x-12 gap-y-10 min-[1000px]:grid-cols-[1.25fr_1fr]">
        <section className="card flex flex-col gap-4 p-6 sm:p-8">
          <h3 className="text-lg font-medium tracking-tight">Within €1 of Brévane&apos;s invoice</h3>
          <ul className="flex flex-col gap-4">
            {rows.map((row) => (
              <li key={`${row.branch} ${row.plan}`} className="grid grid-cols-[1fr_auto] items-end gap-x-4 gap-y-1.5">
                <span>
                  <span className="font-medium">{row.branch}</span> <span className="text-muted">· {row.plan}</span>
                </span>
                <span className="text-lg tabular-nums">
                  {row.matched} of {row.total}
                </span>
                <span aria-hidden className="col-span-2 h-2 overflow-hidden rounded-full bg-line">
                  <span className="block h-full w-(--share) rounded-full bg-kept" style={{ "--share": `${(row.matched * 100) / Math.max(row.total, 1)}%` } as CSSProperties} />
                </span>
              </li>
            ))}
          </ul>
        </section>

        <section className="flex flex-col gap-4 min-[1000px]:pt-10">
          <h3 className="text-lg font-medium tracking-tight">Why the others differ</h3>
          <table className="w-full text-left">
            <thead className="text-sm text-muted">
              <tr className="border-b border-line">
                <th className="py-2 font-normal">Reason</th>
                <th className="py-2 pl-4 text-right font-normal">Paris</th>
                <th className="py-2 pl-4 text-right font-normal">Lyon</th>
              </tr>
            </thead>
            <tbody>
              {gaps.map((g) => (
                <tr key={g.gap} className="border-b border-line">
                  <td className="py-3">{GAP_TEXT[g.gap] ?? g.gap}</td>
                  <td className="py-3 pl-4 text-right text-lg tabular-nums">{g.paris}</td>
                  <td className="py-3 pl-4 text-right text-lg tabular-nums">{g.lyon}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="text-sm text-pretty text-muted">
            Where the machine is known, Brévane billed €{overbilled.toLocaleString("en-GB")} more than its own rules allow, and €{underbilled.toLocaleString("en-GB")} less. When a report does not name the machine, the engine applies the
            contract in the customer&apos;s favour and asks a person.
          </p>
        </section>
      </div>
    </div>
  );
}
