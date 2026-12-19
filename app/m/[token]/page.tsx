import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { customerMachineView } from "@/components/technician/build";
import { MachineScreen } from "@/components/technician/MachineScreen";
import { machineByToken } from "@/lib/data";

export const metadata: Metadata = { title: "Your machine · coldflow.ai", robots: { index: false } };

/** Opened by a phone's camera from the label. Only what the customer may see is sent here; the technician view is asked for separately. */
export default async function MachinePage({ params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const machine = machineByToken(token);
  if (!machine) notFound();
  return <MachineScreen view={customerMachineView(machine)} />;
}
