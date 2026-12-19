import { runProof } from "@/lib/proof/run";

export const dynamic = "force-dynamic";

/** Runs every check now, on the server, and returns what it found. No AI model, nothing saved. */
export function POST() {
  return Response.json(runProof());
}
