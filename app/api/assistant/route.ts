import { z } from "zod";
import { callState } from "@/lib/assistant/call";
import { accountOf } from "@/lib/assistant/callers";
import { converse } from "@/lib/assistant/converse";
import { getMachine } from "@/lib/data";
import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitCalls } from "@/lib/limits";

const callRequest = z.object({
  lines: z.array(z.object({ role: z.enum(["caller", "assistant"]), text: z.string().trim().min(1).max(1200) })).min(1).max(40),
  state: callState,
});

/** One answer of the phone assistant. Send the whole call so far and the state the last answer returned. */
export const POST = (request: Request) =>
  answer(async () => {
    const { success, data } = callRequest.safeParse(await request.json().catch(() => null));
    if (!success || data.lines.at(-1)?.role !== "caller") return problem("This request is incomplete.", 400);
    const { lines, state } = data;
    const customer = state.customerId ? accountOf(state.customerId) : null;
    const machine = state.machineId ? getMachine(state.machineId) : null;
    if ((state.customerId && !customer) || (state.machineId && machine?.customerId !== customer?.id)) return problem("This customer or machine is unknown.", 400);
    if (state.handedOver) return problem("This call was handed over to a colleague.", 409);

    const space = await demoSpace();
    await limitCalls(request, space);
    const { reply, state: next, logged, handover } = await converse({ lines, state, space });
    return Response.json({ reply, state: next, logged, handover });
  });
