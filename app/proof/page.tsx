import type { Metadata } from "next";
import { ProofRun } from "@/components/proof/ProofRun";
import { Steps } from "@/components/proof/Steps";
import { PageHeader } from "@/components/ui/PageHeader";
import { STEPS } from "@/lib/proof/steps";

export const metadata: Metadata = { title: "How we check our numbers · coldflow.ai" };

/** The evidence: one button runs every check on the server, and the route of a visit shows who does what. */
export default function ProofPage() {
  return (
    <div className="min-h-dvh bg-surface">
      <PageHeader />
      <main className="mx-auto flex max-w-7xl flex-col gap-16 px-5 pt-4 pb-24 sm:px-8">
        <ProofRun>
          <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">How we check our numbers</h1>
          <p className="text-lg text-pretty text-muted">
            Our engine prices visits Brévane really invoiced, then we compare. The checks run on our server when you press the button. No AI model takes part, and nothing here is written in advance.
          </p>
        </ProofRun>

        <section className="flex flex-col gap-8">
          <div className="flex max-w-3xl flex-col gap-2">
            <h2 className="text-lg font-medium tracking-tight">Who does what</h2>
            <p className="text-lg text-pretty text-muted">The model understands words. Code calculates every amount. A person approves anything that commits Brévane.</p>
          </div>
          <Steps steps={STEPS} />
        </section>
      </main>
    </div>
  );
}
