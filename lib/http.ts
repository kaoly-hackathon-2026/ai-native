import "server-only";
import { AiUnavailable } from "./ai";
import { TooManyCalls } from "./limits";
import { SpaceFull, StateUnavailable } from "./state";

export const problem = (message: string, status: number) => Response.json({ error: message }, { status });

/** Runs a route and turns known failures into clear answers. */
export async function answer(run: () => Promise<Response>): Promise<Response> {
  try {
    return await run();
  } catch (error) {
    if (error instanceof StateUnavailable) return problem("Live updates are unavailable right now.", 503);
    if (error instanceof SpaceFull) return problem("This demo is full. Start it over.", 409);
    if (error instanceof TooManyCalls) return problem("That is a lot of requests. Try again in a few minutes.", 429);
    if (error instanceof AiUnavailable) return problem("This could not be understood right now. Try again.", 502);
    throw error;
  }
}
