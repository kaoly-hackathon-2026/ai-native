import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { machineView } from "@/components/technician/build";
import { PrintButton } from "@/components/technician/PrintButton";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { Tag } from "@/components/ui/Tag";
import { allStops, getCustomer, getMachine, getTechnician } from "@/lib/data";
import type { Machine } from "@/lib/types";

export const metadata: Metadata = { title: "Machine labels · coldflow.ai" };

/**
 * One label per machine visited this week, or on one technician's route: stuck on during the visit, no extra trip.
 * On screen they are stickers on a Snow sheet, the first one larger to be scanned. On paper every `print:` class
 * brings back the plain sheet: two columns, dashed cutting lines, black on white, no shadow.
 */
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
    <div className="min-h-dvh bg-surface print:bg-page">
      <div className="print:hidden">
        <PageHeader>
          <PrintButton />
        </PageHeader>
        <div className="flex flex-col gap-3 px-5 pt-4 pb-8 sm:px-8">
          <h1 className="text-4xl font-medium tracking-tight sm:text-5xl">Scan one with your phone</h1>
          <p className="max-w-2xl text-lg text-pretty text-muted">
            It opens the machine&apos;s page, as it would for a customer.{" "}
            {technician ? `${labels.length} labels for ${technician.firstName} ${technician.lastName}'s route this week.` : `${labels.length} labels for the machines visited this week.`} Stick one on each machine during the visit.
          </p>
        </div>
      </div>
      <main className="grid grid-cols-2 gap-4 px-5 pb-12 sm:grid-cols-3 sm:gap-5 sm:px-8 lg:grid-cols-5 xl:grid-cols-6 print:grid-cols-2 print:gap-0 print:p-0">
        {labels.map(({ machine, view, customer, svg }, i) => {
          const first = i === 0;
          return (
            <article
              key={machine.id}
              className={`card relative flex break-inside-avoid flex-col items-center gap-3 p-4 text-center print:col-span-1 print:row-span-1 print:gap-4 print:rounded-none print:border-dashed print:border-muted print:p-6 print:shadow-none ${first ? "col-span-2 row-span-2 justify-center gap-4 p-6 shadow-float sm:p-8" : ""}`}
            >
              {first && (
                <Tag tone="live" icon="scan" className="print:hidden">
                  Try this one
                </Tag>
              )}
              <Image src="/brand/mark.svg" alt="" width={36} height={36} unoptimized className={first ? "" : "hidden print:block"} />
              <div className={`w-full rounded-block border border-line bg-page print:max-w-52 print:border-0 print:p-0 ${first ? "max-w-72 p-5" : "max-w-40 p-3"}`} dangerouslySetInnerHTML={{ __html: svg }} />
              <div className={`flex-col gap-1 print:flex ${first ? "flex" : "hidden"}`}>
                <p className="text-2xl leading-tight font-medium tracking-tight text-balance">Trouble with this machine? Scan me.</p>
                <p lang="fr" className="text-lg text-balance">
                  Un souci avec cette machine ? Scannez-moi.
                </p>
              </div>
              <p className="hidden text-base text-muted print:block">
                {view.name.en} {view.brand} · {customer}
              </p>
              <p className="flex flex-col print:hidden">
                <span className={`font-medium text-pretty ${first ? "text-lg" : ""}`}>
                  {view.name.en} {view.brand}
                </span>
                <span className="text-sm text-pretty text-muted">{customer}</span>
              </p>
              <Link
                href={`/m/${machine.token}`}
                aria-label={`Open the page of this label: ${view.name.en} ${view.brand}, ${customer}`}
                className="press mt-auto inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-sm text-live underline-offset-4 hover:bg-live-soft hover:underline print:hidden"
              >
                Open
                <Icon name="arrow" size={18} />
              </Link>
            </article>
          );
        })}
      </main>
    </div>
  );
}
