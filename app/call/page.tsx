import type { Metadata } from "next";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { PageHeader } from "@/components/ui/PageHeader";
import { likelyCallers } from "@/lib/assistant/callers";
import { getCustomer, machineByToken } from "@/lib/data";
import { CallScreen } from "./CallScreen";
import { confirmedVisits } from "./visits";

export const metadata: Metadata = { title: "Call Brévane · coldflow.ai" };

/** "/call", or "/call?machine=<token>" from a machine's QR label: the machine is then already known. */
export default async function CallPage({ searchParams }: { searchParams: Promise<{ machine?: string }> }) {
  const { machine: token } = await searchParams;
  const machine = token ? machineByToken(token) : null;
  const customer = machine ? getCustomer(machine.customerId) : null;
  const callers = likelyCallers();
  const visits = Object.fromEntries([...callers.map((caller) => caller.id), ...(customer ? [customer.id] : [])].map((id) => [id, confirmedVisits(id)]));
  return (
    <div className="flex min-h-dvh flex-col bg-surface">
      <PageHeader>
        <LanguageChoice />
      </PageHeader>
      <main className="mx-auto flex w-full max-w-xl flex-1 flex-col px-5">
        <CallScreen
          callers={callers}
          visits={visits}
          machine={machine && customer && token ? { token, type: machine.type, location: machine.location, customer: customer.name, customerId: customer.id } : null}
          unknownLabel={!!token && !machine}
        />
      </main>
    </div>
  );
}
