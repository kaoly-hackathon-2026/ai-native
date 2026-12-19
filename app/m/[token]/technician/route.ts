import { technicianMachineView } from "@/components/technician/build";
import { getTechnician, machineByToken } from "@/lib/data";
import { problem } from "@/lib/http";

/** The technician view of a machine: history, contract, parts. Only sent once the technician view is chosen. */
export async function GET(request: Request, { params }: { params: Promise<{ token: string }> }) {
  const { token } = await params;
  const machine = machineByToken(token);
  if (!machine) return problem("This label is unknown.", 404);
  const technician = getTechnician(new URL(request.url).searchParams.get("technician") ?? "");
  return Response.json(technicianMachineView(machine, technician?.id ?? null), { headers: { "Cache-Control": "private, no-store" } });
}
