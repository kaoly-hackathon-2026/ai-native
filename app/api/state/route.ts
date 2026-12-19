import { TODAY } from "@/lib/clock";
import { getTechnician, stopsOn } from "@/lib/data";
import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitActions } from "@/lib/limits";
import { dayOfTechnician } from "@/lib/reset-day";
import { readEvents, removeEvents, resetSpace } from "@/lib/state";

export const GET = () =>
  answer(async () => Response.json({ events: await readEvents(await demoSpace()) }, { headers: { "Cache-Control": "no-store" } }));

/** With `?technician=`, starts only that technician's day over; without, the whole demo. */
export const DELETE = (request: Request) =>
  answer(async () => {
    const space = await demoSpace();
    await limitActions(request);
    const technicianId = new URL(request.url).searchParams.get("technician");
    if (technicianId === null) {
      await resetSpace(space);
      return new Response(null, { status: 204 });
    }
    const technician = getTechnician(technicianId);
    if (!technician) return problem("Unknown technician.", 404);
    const stopIds = new Set(stopsOn(TODAY, technician.id).map((stop) => stop.id));
    await removeEvents(space, dayOfTechnician(technician.id, stopIds));
    return new Response(null, { status: 204 });
  });
