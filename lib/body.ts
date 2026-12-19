import "server-only";

export class BodyTooLarge extends Error {}

/** Every JSON body we accept is short: a signature drawn with a finger is the longest. */
const MAX_JSON = 100_000;

/** Reads a JSON body, or null when it is not JSON. Refuses an oversized one before parsing it. */
export async function readJson(request: Request, max = MAX_JSON): Promise<unknown> {
  if (Number(request.headers.get("content-length") ?? 0) > max) throw new BodyTooLarge();
  const body = await request.text();
  if (body.length > max) throw new BodyTooLarge();
  try {
    return JSON.parse(body);
  } catch {
    return null;
  }
}
