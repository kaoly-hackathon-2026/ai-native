import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { stopView } from "@/components/technician/build";
import { RouteScreen } from "@/components/technician/RouteScreen";
import type { StopView } from "@/components/technician/views";
import { TODAY } from "@/lib/clock";
import { getTechnician, stopsOn } from "@/lib/data";
import { translate } from "@/lib/voice/translate";

export const metadata: Metadata = { title: "My next stop · coldflow.ai" };

/** A slow or failed translation never holds the route back: the French words show alone, labelled as French. */
const TRANSLATION_WAIT_MS = 4000;

async function inEnglish(stop: StopView): Promise<StopView> {
  if (!stop.customerWords) return stop;
  const timeout = new Promise<null>((resolve) => setTimeout(() => resolve(null), TRANSLATION_WAIT_MS));
  const english = await Promise.race([translate(stop.customerWords).catch(() => null), timeout]);
  return { ...stop, customerWordsInEnglish: english || null };
}

export default async function RoutePage({ params }: { params: Promise<{ technicianId: string }> }) {
  // Rendered on each visit, so a translation that failed once is tried again instead of being cached.
  await connection();
  const { technicianId } = await params;
  const technician = getTechnician(technicianId);
  if (!technician) notFound();
  const stops = await Promise.all(stopsOn(TODAY, technician.id).map(stopView).map(inEnglish));
  return <RouteScreen technicianId={technician.id} firstName={technician.firstName} date={TODAY} stops={stops} />;
}
