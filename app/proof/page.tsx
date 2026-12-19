import type { Metadata } from "next";
import { ProofRun } from "@/components/proof/ProofRun";
import { PageHeader } from "@/components/ui/PageHeader";
import { STEPS } from "@/lib/proof/steps";

export const metadata: Metadata = { title: "How we check our numbers · coldflow.ai" };

export default function ProofPage() {
  return (
    <>
      <PageHeader />
      <main className="mx-auto flex max-w-6xl flex-col gap-16 px-5 pb-24 pt-6 sm:px-8">
        <div className="flex max-w-3xl flex-col gap-4">
          <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">How we check our numbers</h1>
          <p className="text-lg text-muted">
            Our engine prices 300 visits Brévane really invoiced, then we compare. The checks run on our server when you press the button. No AI model takes part,
            and nothing here is written in advance.
          </p>
        </div>

        <ProofRun />

        <section className="flex flex-col gap-4">
          <h2 className="text-2xl font-medium tracking-tight">Who does what</h2>
          <p className="max-w-3xl text-muted">The model understands words. Code calculates every amount. A person approves anything that commits Brévane.</p>
          <ul className="border-t border-line md:hidden">
            {STEPS.map((s) => (
              <li key={s.step} className="flex flex-col gap-1 border-b border-line py-4">
                <p className="font-medium">
                  {s.step} <span className={s.by === "AI" ? "text-accent" : "text-muted"}>· {s.by}</span>
                </p>
                <p>Reads: {s.reads}</p>
                <p>Writes: {s.writes}</p>
                <p className="text-muted">A person: {s.person}</p>
              </li>
            ))}
          </ul>
          <div className="hidden md:block">
            <table className="w-full text-left">
              <thead className="text-muted">
                <tr className="border-b border-line">
                  <th className="py-2 pr-4 font-normal">Step</th>
                  <th className="py-2 pr-4 font-normal">By</th>
                  <th className="py-2 pr-4 font-normal">Reads</th>
                  <th className="py-2 pr-4 font-normal">Writes</th>
                  <th className="py-2 font-normal">A person</th>
                </tr>
              </thead>
              <tbody>
                {STEPS.map((s) => (
                  <tr key={s.step} className="border-b border-line align-top">
                    <td className="py-3 pr-4 font-medium">{s.step}</td>
                    <td className={`py-3 pr-4 ${s.by === "AI" ? "text-accent" : ""}`}>{s.by}</td>
                    <td className="py-3 pr-4">{s.reads}</td>
                    <td className="py-3 pr-4">{s.writes}</td>
                    <td className="py-3">{s.person}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </>
  );
}
