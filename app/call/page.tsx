import type { Metadata } from "next";
import { PageHeader } from "@/components/ui/PageHeader";
import { LanguageChoice } from "@/components/ui/LanguageChoice";
import { likelyCallers } from "@/lib/assistant/callers";
import { getCustomer, machineByToken } from "@/lib/data";
import { CallScreen } from "./CallScreen";

export const metadata: Metadata = { title: "Call Brévane · coldflow.ai" };

/** "/call", or "/call?machine=<token>" from a machine's QR label: the machine is then already known. */
export default async function CallPage({ searchParams }: { searchParams: Promise<{ machine?: string }> }) {
  const { machine: token } = await searchParams;
  const machine = token ? machineByToken(token) : null;
  const customer = machine ? getCustomer(machine.customerId) : null;
  return (
    <div className="flex min-h-dvh flex-col">
      <PageHeader>
        <LanguageChoice />
      </PageHeader>
      <main className="mx-auto flex w-full max-w-2xl flex-1 flex-col px-5 sm:px-8">
        <CallScreen
          callers={likelyCallers()}
          machine={machine && customer && token ? { token, type: machine.type, location: machine.location, customer: customer.name } : null}
          unknownLabel={!!token && !machine}
        />
      </main>
    </div>
  );
}
