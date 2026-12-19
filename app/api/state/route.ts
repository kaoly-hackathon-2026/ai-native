import { demoSpace } from "@/lib/demo";
import { answer } from "@/lib/http";
import { readEvents, resetSpace } from "@/lib/state";

export const GET = () =>
  answer(async () => Response.json({ events: await readEvents(await demoSpace()) }, { headers: { "Cache-Control": "no-store" } }));

export const DELETE = () =>
  answer(async () => {
    await resetSpace(await demoSpace());
    return new Response(null, { status: 204 });
  });
