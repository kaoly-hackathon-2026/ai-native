import type { Metadata } from "next";
import { headers } from "next/headers";
import QRCode from "qrcode";
import { machineView } from "@/components/technician/build";
import { PrintButton } from "@/components/technician/PrintButton";
import { PageHeader } from "@/components/ui/PageHeader";
import { allStops, getCustomer, getMachine, getTechnician } from "@/lib/data";
import type { Machine } from "@/lib/types";

export const metadata: Metadata = { title: "Machine labels · coldflow.ai" };

/** One label per machine visited this week, or on one technician's route: stuck on during the visit, no extra trip. */
export default async function LabelsPage({ searchParams }: { searchParams: Promise<{ technician?: string }> }) {
  const { technician: technicianId } = await searchParams;
  const technician = technicianId ? getTechnician(technicianId) : null;
  const machines = new Map<string, Machine>();
  for (const stop of allStops().sort((a, b) => a.date.localeCompare(b.date) || a.slot.localeCompare(b.slot))) {
    if (technician && stop.technicianId !== technician.id) continue;
    const machine = getMachine(stop.machineId);
    if (machine) machines.set(machine.id, machine);
  }

  const host = (await headers()).get("host") ?? "localhost:3000";
  const origin = `${host.startsWith("localhost") ? "http" : "https"}://${host}`;
  const labels = await Promise.all(
    [...machines.values()].map(async (machine) => ({
      machine,
      view: machineView(machine),
      customer: getCustomer(machine.customerId)?.name ?? "",
      svg: await QRCode.toString(`${origin}/m/${machine.token}`, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0b1418", light: "#ffffff" } }),
    })),
  );

  return (
    <div className="min-h-dvh">
      <div className="print:hidden">
        <PageHeader>
          <PrintButton />
        </PageHeader>
        <p className="px-5 pb-6 text-lg text-muted sm:px-8">
          {technician ? `${labels.length} labels for ${technician.firstName} ${technician.lastName}'s route this week.` : `${labels.length} labels for the machines visited this week.`}{" "}
          Stick one on each machine during the visit.
        </p>
      </div>
      <main className="grid grid-cols-1 gap-6 px-5 pb-10 sm:grid-cols-2 sm:px-8 lg:grid-cols-3 print:grid-cols-2 print:gap-0 print:p-0">
        {labels.map(({ machine, view, customer, svg }) => (
          <article key={machine.id} className="flex break-inside-avoid flex-col items-center gap-4 rounded-card border border-line p-6 text-center print:rounded-none print:border-dashed">
            <div className="w-full max-w-56" dangerouslySetInnerHTML={{ __html: svg }} />
            <p className="text-2xl font-medium tracking-tight">Trouble with this machine? Scan me.</p>
            <p lang="fr" className="text-lg">
              Un souci avec cette machine ? Scannez-moi.
            </p>
            <p className="text-base text-muted">
              {view.name.en} {view.brand} · {customer}
            </p>
          </article>
        ))}
      </main>
    </div>
  );
}
