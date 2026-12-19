import { z } from "zod";
import { warrantyOfReport } from "@/components/technician/build";
import { getStop } from "@/lib/data";
import { problem } from "@/lib/http";

const request = z.object({
  stopId: z.string().max(40),
  machineId: z.string().max(40).nullable(),
  refs: z.array(z.string().max(40).nullable()).max(20),
});

/** The manufacturer warranty on the parts of a report not saved yet. Calculated by the engine, no model involved. */
export async function POST(incoming: Request) {
  const { success, data } = request.safeParse(await incoming.json().catch(() => null));
  const stop = success ? getStop(data.stopId) : null;
  if (!success || !stop) return problem("This request is incomplete or unknown.", 400);
  const warranty = warrantyOfReport(stop, { machineId: data.machineId, parts: data.refs.map((ref) => ({ ref, quote: "", quantity: 1 })) });
  return Response.json({ warranty }, { headers: { "Cache-Control": "private, no-store" } });
}
