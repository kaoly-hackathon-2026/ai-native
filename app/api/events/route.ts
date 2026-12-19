import { getCustomer, getMachine, getPart, getStop, getTechnician } from "@/lib/data";
import { demoSpace } from "@/lib/demo";
import { eventRequest, type ClientEvent } from "@/lib/events";
import { readJson } from "@/lib/body";
import { answer, problem } from "@/lib/http";
import { limitActions } from "@/lib/limits";
import { addEvent } from "@/lib/state";
import { tripCheckOf } from "@/lib/trips/checks";

const MAX_BODY = 16_000;

/** Refuses anything that does not exist in Brévane's data. */
function exists(event: ClientEvent): boolean {
  switch (event.kind) {
    case "suggestion_answered":
      return !!getStop(event.stopId);
    case "breakdown_logged":
      return (
        !!getCustomer(event.customerId) &&
        (!event.machineId || getMachine(event.machineId)?.customerId === event.customerId) &&
        event.parts.every((ref) => getPart(ref))
      );
    case "breakdown_scheduled": {
      const technician = getTechnician(event.technicianId);
      const customer = getCustomer(event.customerId);
      return (
        !!technician && !!customer && technician.branch === event.branch && customer.branch === event.branch &&
        (!event.machineId || getMachine(event.machineId)?.customerId === event.customerId)
      );
    }
    case "return_scheduled":
      return getStop(event.stopId)?.status === "waiting_for_part";
    case "trip_checked":
      return !!tripCheckOf(event.stopId);
    case "stops_grouped":
      return !!getTechnician(event.technicianId) && event.stopIds.every((id) => getStop(id));
    case "draft_reviewed":
      return true;
  }
}

export const POST = (request: Request) =>
  answer(async () => {
    const { success, data } = eventRequest.safeParse(await readJson(request, MAX_BODY));
    if (!success || !exists(data.event)) return problem("This request is incomplete or unknown.", 400);
    await limitActions(request);
    return Response.json(await addEvent(await demoSpace(), data.author, data.event), { status: 201 });
  });
