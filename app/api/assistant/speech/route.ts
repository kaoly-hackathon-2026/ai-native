import { z } from "zod";
import { speak } from "@/lib/assistant/speak";
import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitCalls } from "@/lib/limits";

const speechRequest = z.object({ text: z.string().trim().min(1).max(800), language: z.enum(["en", "fr"]).default("en") });

/** The assistant's answer, spoken. Returns an MP3. */
export const POST = (request: Request) =>
  answer(async () => {
    const { success, data } = speechRequest.safeParse(await request.json().catch(() => null));
    if (!success) return problem("There is nothing to say in this request.", 400);
    await limitCalls(request, await demoSpace());
    return new Response(await speak(data.text, data.language), { headers: { "Content-Type": "audio/mpeg", "Cache-Control": "no-store" } });
  });
