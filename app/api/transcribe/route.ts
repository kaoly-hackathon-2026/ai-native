import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitCalls } from "@/lib/limits";
import { audioExtension, transcribe } from "@/lib/voice/transcribe";

/** The host refuses larger requests anyway. Several minutes of speech fit. */
const MAX_AUDIO = 4_000_000;

/** Form fields: "audio", and "language" (en or fr) when it is known. */
export const POST = (request: Request) =>
  answer(async () => {
    const form = await request.formData().catch(() => null);
    const audio = form?.get("audio");
    const language = form?.get("language");
    if (!(audio instanceof Blob) || !audio.size) return problem("There is no recording in this request.", 400);
    if (audio.size > MAX_AUDIO) return problem("This recording is too long.", 413);
    if (!audioExtension(audio.type)) return problem("This recording format is not supported.", 415);
    await limitCalls(request, await demoSpace());

    const text = await transcribe(audio, language === "en" || language === "fr" ? language : undefined);
    return text ? Response.json({ text }) : problem("Nothing was heard. Try again closer to the phone.", 422);
  });
