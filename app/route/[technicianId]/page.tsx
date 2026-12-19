import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { stopView } from "@/components/technician/build";
import { RouteScreen } from "@/components/technician/RouteScreen";
import { TODAY } from "@/lib/clock";
import { getTechnician, stopsOn } from "@/lib/data";

export const metadata: Metadata = { title: "My next stop · coldflow.ai" };

export default async function RoutePage({ params }: { params: Promise<{ technicianId: string }> }) {
  const { technicianId } = await params;
  const technician = getTechnician(technicianId);
  if (!technician) notFound();
  return <RouteScreen technicianId={technician.id} firstName={technician.firstName} date={TODAY} stops={stopsOn(TODAY, technician.id).map(stopView)} />;
}
