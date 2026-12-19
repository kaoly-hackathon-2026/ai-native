import { z } from "zod";
import { readCall, saveCall, type Call } from "@/lib/assistant/calls";
import { converse, startCall } from "@/lib/assistant/converse";
import { readJson } from "@/lib/body";
import { getCustomer, machineByToken } from "@/lib/data";
import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitActions, limitCalls } from "@/lib/limits";

const language = z.enum(["en", "fr"]).default("en");

/** Starts a call. "caller" stands in for the number the phone system recognises; "machine" is the token of a QR label. */
const start = z.object({ start: z.literal(true), caller: z.string().max(40).nullable().default(null), machine: z.string().max(40).nullable().default(null), language });
/** The caller's next words. */
const turn = z.object({ callId: z.uuid(), text: z.string().trim().min(1).max(1000), language });

/** What the screen shows: the conversation, what the office received, and whether a person takes over. */
const view = (call: Call) => ({
  callId: call.id,
  lines: call.lines,
  ended: call.ended,
  logged: call.logged.map(({ priority, parts, card }) => ({ priority, card, parts: parts.map(({ name, frenchName, place, vansWithIt, inWarehouse, inOtherBranch }) => ({ name, frenchName, place, vansWithIt, inWarehouse, inOtherBranch })) })),
});

export const POST = (request: Request) =>
  answer(async () => {
    const body = await readJson(request);
    const space = await demoSpace();

    const opening = start.safeParse(body);
    if (opening.success) {
      const { caller, machine: token, language } = opening.data;
      const machine = token ? machineByToken(token) : null;
      const customer = machine ? getCustomer(machine.customerId) : caller ? getCustomer(caller) : null;
      if ((token && !machine) || (caller && !customer)) return problem("This label or caller is unknown.", 400);
      await limitActions(request);
      const call = startCall({ customerId: customer ? (customer.duplicateOf ?? customer.id) : null, machineId: machine?.id ?? null, language });
      await saveCall(space, call);
      return Response.json(view(call), { status: 201 });
    }

    const next = turn.safeParse(body);
    if (!next.success) return problem("This request is incomplete or unknown.", 400);
    const call = await readCall(space, next.data.callId);
    if (!call) return problem("This call has ended. Call again.", 404);
    if (call.ended) return Response.json(view(call));

    await limitCalls(request, space);
    try {
      await converse(space, call, next.data.text, next.data.language);
    } finally {
      // Even when the answer failed, a breakdown already logged stays known to this call.
      await saveCall(space, call);
    }
    return Response.json(view(call));
  });
