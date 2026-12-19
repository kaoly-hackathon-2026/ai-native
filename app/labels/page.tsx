import type { Metadata } from "next";
import { headers } from "next/headers";
import Image from "next/image";
import Link from "next/link";
import QRCode from "qrcode";
import { machineView } from "@/components/technician/build";
import { ButtonLink } from "@/components/ui/Button";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import { allStops, getCustomer, getMachine, getTechnician } from "@/lib/data";
import type { Machine } from "@/lib/types";
import { GOOD_MODELS } from "./good-models";
import { PrintAll } from "./PrintAll";

export const metadata: Metadata = { title: "Machine labels · coldflow.ai" };

/** A number from 0 to n - 1, drawn on the server for each visit: the page is rendered on demand. */
const draw = (n: number) => Math.floor(Math.random() * n);

const qr = (url: string) => QRCode.toString(url, { type: "svg", margin: 0, errorCorrectionLevel: "M", color: { dark: "#0b1418", light: "#ffffff" } });

/**
 * On screen: one sticker, large, for a machine drawn at random among those whose 3D model looks finished, and "Another machine".
 * On paper: the plain sheet as before, one label per machine visited this week (or on one technician's route),
 * two columns, dashed cutting lines, black on white.
 */
export default async function LabelsPage({ searchParams }: { searchParams: Promise<{ technician?: string; pick?: string }> }) {
  const { technician: technicianId, pick } = await searchParams;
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
      svg: await qr(`${origin}/m/${machine.token}`),
    })),
  );

  // The one shown on screen: chosen by `pick`, else at random, among the machines whose model looks finished.
  const pool = labels.filter(({ machine }) => GOOD_MODELS.has(machine.type));
  const wanted = pick !== undefined && /^\d+$/.test(pick) ? Number(pick) : null;
  const shown = pool.length === 0 ? null : wanted !== null ? wanted % pool.length : draw(pool.length);
  const one = shown === null ? null : pool[shown]!;
  const another = pool.length > 1 && shown !== null ? (shown + 1 + draw(pool.length - 1)) % pool.length : null;
  const query = (index: number) => `/labels?${new URLSearchParams({ ...(technician ? { technician: technician.id } : {}), pick: String(index) })}`;

  return (
    <div className="min-h-dvh print:bg-page">
      <div className="print:hidden">
        <PageHeader>
          <PrintAll count={labels.length} />
        </PageHeader>
        <main className="mx-auto grid w-full max-w-5xl items-center justify-items-center gap-6 px-5 pt-2 pb-16 text-center md:grid-cols-[1fr_auto] md:gap-x-10 md:text-left lg:gap-x-16">
          <div className="flex flex-col items-center gap-3 md:col-start-1 md:row-start-1 md:items-start md:self-end md:justify-self-start">
            <h1 className="text-4xl font-medium tracking-tight text-balance sm:text-5xl">Scan it with your phone</h1>
            <p className="max-w-md text-lg text-pretty text-muted">It opens this machine&apos;s page, as it would for a customer.</p>
          </div>
          {one ? (
            <article className="card flex w-full max-w-sm flex-col items-center gap-5 p-6 text-center shadow-float sm:p-8 md:col-start-2 md:row-span-2 md:row-start-1">
              <Image src="/brand/mark.svg" alt="" width={36} height={36} unoptimized />
              <div
                role="img"
                aria-label={`QR code for the ${one.view.name.en} ${one.view.brand} at ${one.customer}`}
                className="w-full max-w-64 rounded-block border border-line bg-page p-5"
                dangerouslySetInnerHTML={{ __html: one.svg }}
              />
              <div className="flex flex-col gap-1">
                <p className="text-2xl leading-tight font-medium tracking-tight text-balance">Trouble with this machine? Scan me.</p>
                <p lang="fr" className="text-lg text-balance">
                  Un souci avec cette machine ? Scannez-moi.
                </p>
              </div>
              <p className="flex w-full flex-col border-t border-line pt-4">
                <span className="text-lg font-medium text-pretty">
                  {one.view.name.en} {one.view.brand}
                </span>
                <span className="text-base text-pretty text-muted">{one.customer}</span>
              </p>
            </article>
          ) : (
            <p className="text-lg">No machine to label{technician ? ` on ${technician.firstName}'s route` : ""} this week.</p>
          )}
          <div className="flex flex-col items-center gap-2 md:col-start-1 md:row-start-2 md:items-start md:self-start md:justify-self-start md:-ml-1">
            {another !== null && (
              <ButtonLink href={query(another)} scroll={false}>
                <Icon name="rotate" />
                Another machine
              </ButtonLink>
            )}
            {one && (
              <Link
                href={`/m/${one.machine.token}`}
                className="press inline-flex min-h-11 items-center gap-2 rounded-full px-4 text-base text-live underline-offset-4 hover:bg-live-soft hover:underline"
              >
                No phone at hand? Open its page
                <Icon name="arrow" size={18} />
              </Link>
            )}
          </div>
        </main>
      </div>

      {/* The full sheet, on paper only, as it was printed before. */}
      <div className="hidden print:grid print:grid-cols-2">
        {labels.map(({ machine, view, customer, svg }) => (
          <article key={machine.id} className="flex break-inside-avoid flex-col items-center gap-4 rounded-none border border-dashed border-muted p-6 text-center">
            <Image src="/brand/mark.svg" alt="" width={36} height={36} unoptimized />
            <div className="w-full max-w-52" dangerouslySetInnerHTML={{ __html: svg }} />
            <div className="flex flex-col gap-1">
              <p className="text-2xl leading-tight font-medium tracking-tight text-balance">Trouble with this machine? Scan me.</p>
              <p lang="fr" className="text-lg text-balance">
                Un souci avec cette machine ? Scannez-moi.
              </p>
            </div>
            <p className="text-base text-muted">
              {view.name.en} {view.brand} · {customer}
            </p>
          </article>
        ))}
      </div>
    </div>
  );
}
