import { z } from "zod";
import { readJson } from "@/lib/body";
import { getStop } from "@/lib/data";
import { demoSpace } from "@/lib/demo";
import { answer, problem } from "@/lib/http";
import { limitActions, limitCalls } from "@/lib/limits";
import { billReport } from "@/lib/voice/bill";
import { confirmedReport, isPossible, saveReport } from "@/lib/voice/confirm";
import { NotAReport, understand, withAnswer } from "@/lib/voice/understand";

const words = (max: number) => z.string().trim().min(1).max(max);

/** "reply" answers the question of an earlier report: send that report's transcript and its question back. */
const spoken = z.object({
  stopId: words(40),
  text: words(4000),
  language: z.enum(["en", "fr"]).default("en"),
  reply: z.object({ transcript: words(12_000), question: words(400) }).optional(),
});

/** The customer's finger signature: SVG path data, moves and lines only. */
const signature = z.string().max(20_000).regex(/^M[\d ML]*$/);
/** The report the technician has read and confirmed, corrected or not. */
const confirmed = z.object({ stopId: words(40), author: words(60), report: confirmedReport, signature: signature.optional() });

const reportRequest = z.union([confirmed, spoken]);

const NOT_A_REPORT = {
  en: "Say what you did on this visit, and whether it works again.",
  fr: "Dites ce que vous avez fait pendant cette visite, et si ça remarche.",
};

/** Words in: the report and its invoice, not saved. Confirmed report in: calculated again here, then saved. */
export const POST = (request: Request) =>
  answer(async () => {
    const { success, data } = reportRequest.safeParse(await readJson(request));
    const stop = success ? getStop(data.stopId) : null;
    if (!success || !stop) return problem("This request is incomplete or unknown.", 400);
    const space = await demoSpace();

    if ("report" in data) {
      if (!isPossible(data.report, stop)) return problem("This machine or part does not belong to this visit.", 400);
      await limitActions(request);
      return Response.json(await saveReport(space, data.author, stop, data.report, data.signature), { status: 201 });
    }

    await limitCalls(request, space);
    const { text, language, reply } = data;
    try {
      const report = await understand({ text: reply ? withAnswer(reply.transcript, reply.question, text) : text, stop, language });
      return Response.json({ report, invoice: billReport(stop, report) });
    } catch (error) {
      if (error instanceof NotAReport) return problem(NOT_A_REPORT[language], 422);
      throw error;
    }
  });
