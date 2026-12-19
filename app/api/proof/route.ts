import { answer } from "@/lib/http";
import { limitActions } from "@/lib/limits";
import { runProof } from "@/lib/proof/run";

export const dynamic = "force-dynamic";

/** Runs every check now, on the server, and returns what it found. No AI model, nothing saved. */
export const POST = (request: Request) =>
  answer(async () => {
    await limitActions(request);
    return Response.json(runProof());
  });
