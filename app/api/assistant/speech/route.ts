import { z } from "zod";
import { readCall } from "@/lib/assistant/calls";
import { speak } from "@/lib/assistant/speak";
import { readJson } from "@/lib/body";
import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitCalls } from "@/lib/limits";

/** The assistant's last answer in this call, spoken. Only what the assistant said can be spoken: no free text. */
export const POST = (request: Request) =>
  answer(async () => {
    const { success, data } = z.object({ callId: z.uuid() }).safeParse(await readJson(request));
    if (!success) return problem("This request is incomplete or unknown.", 400);
    const space = await demoSpace();
    const call = await readCall(space, data.callId);
    const last = call?.lines.findLast((line) => line.who === "assistant");
    if (!call || !last) return problem("This call has ended. Call again.", 404);

    await limitCalls(request, space);
    const audio = await speak(last.text, call.language);
    return new Response(audio, { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  });
