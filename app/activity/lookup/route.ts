import { z } from "zod";
import { getCustomer, getMachine } from "@/lib/data";
import { answer, problem } from "@/lib/http";

const query = z.object({ customer: z.string().min(1).max(40), machine: z.string().max(40).optional() });

/** What the activity view needs to show a request logged by the assistant: where the customer is, and what machine it is. */
export const GET = (request: Request) =>
  answer(async () => {
    const parsed = query.safeParse(Object.fromEntries(new URL(request.url).searchParams));
    const customer = parsed.success ? getCustomer(parsed.data.customer) : null;
    if (!parsed.success || !customer) return problem("This customer is unknown.", 404);
    const machine = parsed.data.machine ? getMachine(parsed.data.machine) : null;
    return Response.json(
      { customer: { name: customer.name, postcode: customer.postcode, city: customer.city, lat: customer.lat, lon: customer.lon, branch: customer.branch }, machine: machine && machine.customerId === customer.id ? { type: machine.type } : null },
      { headers: { "Cache-Control": "private, max-age=3600" } },
    );
  });
